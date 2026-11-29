package com.kaybuilds.slate;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Reads payment notifications from UPI apps, bank apps and email apps, for the spends a bank no longer texts about
 * (from 1 Jan 2027 HDFC sends no SMS for UPI payments up to Rs 500). Only notifications from the apps below that
 * mention an amount are kept, in the app's private storage, and nothing leaves the phone.
 */
public class NotifListener extends NotificationListenerService {
    static final Map<String, String> APPS = new HashMap<>();   // package -> kind: upi, bank or mail
    static {
        String[] upi = {"com.google.android.apps.nbu.paisa.user", "com.phonepe.app", "net.one97.paytm", "in.org.npci.upiapp",
                "in.amazon.mShop.android.shopping", "com.dreamplug.androidapp", "com.mobikwik_new", "money.super.payments", "com.naviapp",
                "com.whatsapp", "com.hdfcbank.payzapp", "com.enstage.wibmo.hdfc"};
        String[] bank = {"com.snapwork.hdfc", "com.csam.icici.bank.imobile", "com.axis.mobile", "com.sbi.lotusintouch", "com.msf.kbank.mobile", "com.idfcfirstbank.optimus"};
        String[] mail = {"com.google.android.gm", "com.microsoft.office.outlook", "com.yahoo.mobile.client.android.mail"};
        for (String s : upi) APPS.put(s, "upi");
        for (String s : bank) APPS.put(s, "bank");
        for (String s : mail) APPS.put(s, "mail");
    }
    private static final Object LOCK = new Object();
    private static final Pattern MONEY = Pattern.compile("(?i)(₹|\\brs\\.?\\s*\\d|\\binr\\b)");
    private static final Pattern AMT = Pattern.compile("(?i)(?:₹|rs\\.?|inr)\\s*([\\d,]+(?:\\.\\d{1,2})?)");
    private static final Pattern OUT = Pattern.compile("(?i)\\b(paid|sent|payment of|payment to|debited)\\b");
    private static final Pattern IN = Pattern.compile("(?i)\\b(received|sent you|paid you|credited)\\b");
    private static final Pattern NOT_SPEND = Pattern.compile("(?i)\\b(request(ed|ing|s)?|collect|reminder|remind|due|pay now|pay bill|offer|cashback (up to|of up)|scratch card|won|reward|expir\\w*|pending|processing|failed|declined|unsuccessful|refund (initiated|in progress)|split|autopay (set|registered)|mandate (created|set)|limit|kyc|otp|bill (generated|is ready)|statement)\\b");
    private static final Pattern INVISIBLE = Pattern.compile("[\\u200b-\\u200f\\u202a-\\u202e]");

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            String kind = APPS.get(sbn.getPackageName());
            if (kind == null) return;
            Notification n = sbn.getNotification();
            if (n == null || (n.flags & (Notification.FLAG_ONGOING_EVENT | Notification.FLAG_GROUP_SUMMARY)) != 0) return;
            Bundle x = n.extras;
            if (x == null) return;
            String title = str(x.getCharSequence(Notification.EXTRA_TITLE));
            String text = str(x.getCharSequence(Notification.EXTRA_BIG_TEXT));
            if (text.isEmpty()) text = str(x.getCharSequence(Notification.EXTRA_TEXT));
            CharSequence[] lines = x.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
            if (text.isEmpty() && lines != null) { StringBuilder sb = new StringBuilder(); for (CharSequence l : lines) sb.append(l).append('\n'); text = sb.toString(); }
            title = INVISIBLE.matcher(title).replaceAll("").trim();
            text = INVISIBLE.matcher(text).replaceAll("").trim();
            String raw = (title + "\n" + text).trim();
            if (raw.length() < 6 || raw.length() > 1500 || !MONEY.matcher(raw).find()) return;
            if (!store(this, sbn.getPackageName(), title, text, sbn.getPostTime())) return;      // already seen this one

            SharedPreferences p = getSharedPreferences(SmsReceiver.PREFS, Context.MODE_PRIVATE);
            if (!p.getBoolean("notify", false)) return;
            double amt = "upi".equals(kind) ? upiSpend(raw) : SmsReceiver.spendAmount(title.replaceAll("[^A-Za-z ]", " ") + " ALERT", raw);
            if (amt > 0) SmsReceiver.onSpend(this, raw, amt, sbn.getPackageName());
        } catch (Throwable ignored) { }
    }

    private static String str(CharSequence c) { return c == null ? "" : c.toString(); }

    /** Amount if a UPI app says money went out, otherwise 0. */
    static double upiSpend(String raw) {
        String flat = raw.replaceAll("\\s+", " ");
        if (NOT_SPEND.matcher(flat).find()) return 0;
        Matcher o = OUT.matcher(flat), i = IN.matcher(flat);
        if (!o.find()) return 0;
        if (i.find() && i.start() <= o.start()) return 0;
        Matcher a = AMT.matcher(flat);
        if (!a.find()) return 0;
        try { return Double.parseDouble(a.group(1).replace(",", "")); } catch (Exception e) { return 0; }
    }

    private static File file(Context ctx) { return new File(ctx.getFilesDir(), "notifs.json"); }

    private static String read(File f) throws Exception {
        if (!f.exists()) return "[]";
        try (FileInputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int k;
            while ((k = in.read(buf)) > 0) out.write(buf, 0, k);
            String s = new String(out.toByteArray(), StandardCharsets.UTF_8);
            return s.isEmpty() ? "[]" : s;
        }
    }

    /** Keeps the notification for the app. False if the same one (same app and words, within 10 minutes) is already there. */
    static boolean store(Context ctx, String pkg, String title, String text, long ts) {
        synchronized (LOCK) {
            try {
                JSONArray old = new JSONArray(read(file(ctx))), keep = new JSONArray();
                long cutoff = System.currentTimeMillis() - 45L * 86400000L;
                String id = Integer.toHexString((pkg + "|" + title + "|" + text).hashCode()) + Long.toString(ts / 1000, 36);
                for (int i = 0; i < old.length(); i++) {
                    JSONObject o = old.getJSONObject(i);
                    if (o.optLong("d") < cutoff) continue;
                    if (pkg.equals(o.optString("pkg")) && title.equals(o.optString("t")) && text.equals(o.optString("b")) && Math.abs(o.optLong("d") - ts) < 10 * 60000L) return false;
                    keep.put(o);
                }
                JSONObject o = new JSONObject();
                o.put("id", id); o.put("pkg", pkg); o.put("t", title); o.put("b", text); o.put("d", ts);
                keep.put(o);
                JSONArray out = keep;
                if (keep.length() > 400) { out = new JSONArray(); for (int i = keep.length() - 400; i < keep.length(); i++) out.put(keep.get(i)); }
                try (FileOutputStream f = new FileOutputStream(file(ctx))) { f.write(out.toString().getBytes(StandardCharsets.UTF_8)); }
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }

    /** Stored notifications newer than sinceMs, oldest first. */
    static String since(Context ctx, long sinceMs) {
        synchronized (LOCK) {
            try {
                JSONArray all = new JSONArray(read(file(ctx))), out = new JSONArray();
                for (int i = 0; i < all.length(); i++) { JSONObject o = all.getJSONObject(i); if (o.optLong("d") > sinceMs) out.put(o); }
                return out.toString();
            } catch (Exception e) {
                return "[]";
            }
        }
    }
}

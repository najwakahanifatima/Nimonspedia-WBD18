# Testing Push Notifications (sendToUser)

Complete guide for testing the `sendToUser` function and verifying push notifications are working correctly.

## 🚀 Quick Start

Three easy ways to test push notifications:

### 1. Command Line Test (PHP Script)
```bash
php php/src/test-push-notification.php
```

### 2. Browser Test (HTML Interface)
1. Open `http://localhost/test-push-notification.html`
2. Fill in the form
3. Click "Send Test Notification"

### 3. Database Check
```bash
# Check all users
php php/src/check-push-database.php

# Check specific user
php php/src/check-push-database.php 1
```

---

## 📋 Prerequisites Checklist

Before testing, ensure these are configured:

- [ ] **VAPID Keys Generated**
  ```bash
  npm install -g web-push
  web-push generate-vapid-keys
  ```

- [ ] **Environment Variables Set**
  ```env
  VAPID_PUBLIC_KEY=your_public_key
  VAPID_PRIVATE_KEY=your_private_key
  VAPID_SUBJECT=mailto:your-email@example.com
  ```

- [ ] **PHP Dependencies Installed**
  ```bash
  cd php/src
  composer install
  ```

- [ ] **User Subscribed to Notifications**
  - Open app in browser
  - Allow notification permission
  - Subscribe via profile/settings

- [ ] **Service Worker Registered**
  - Check DevTools > Application > Service Workers

---

## 🧪 Testing Methods

### Method 1: PHP Command Line Script

The most comprehensive automated test.

**Run the test:**
```bash
cd php/src
php test-push-notification.php
```

**What it checks:**
1. ✓ VAPID keys configured
2. ✓ Database connection
3. ✓ User subscriptions exist
4. ✓ User preferences enabled
5. ✓ Creates test payload
6. ✓ Sends notification
7. ✓ Returns success/failure

**Expected output:**
```
========================================
STEP 1: Checking Environment Variables
========================================

✓ VAPID keys are configured
  Public Key: BMc2NCngr...
  Private Key: XYZ123...

========================================
STEP 2: Checking Database Connection
========================================

✓ Database connection successful

========================================
STEP 3: Checking User Subscriptions
========================================

✓ Found 1 subscription(s) for user 1
  Subscription 1:
    - ID: 5
    - Endpoint: https://fcm.googleapis.com/fcm/send/...
    - Created: 2025-12-08 10:30:00

========================================
STEP 6: Sending Push Notification
========================================

✓ Push notification sent successfully!
  Check your browser for the notification.
```

**Configuration:**
Edit the script to change test settings:
```php
// Line 13-14
$TEST_USER_ID = 1; // Your test user ID
$TEST_NOTIFICATION_TYPE = 'chat'; // Options: 'chat', 'auction', 'order'
```

---

### Method 2: Browser HTML Interface

Visual, interactive testing interface.

**Steps:**
1. Open `http://localhost/test-push-notification.html`
2. System status shows automatically
3. Configure test notification:
   - Recipient User ID
   - Notification Type
   - Type-specific fields
4. Click "Send Test Notification"
5. Check logs section for results

**Features:**
- ✓ Real-time system status checks
- ✓ Visual form for all notification types
- ✓ Quick action buttons
- ✓ Live logging
- ✓ Browser permission checker
- ✓ Subscription status checker

**Quick Actions:**
- **Check Permission** - Shows current notification permission
- **Check Subscription** - Shows if user is subscribed
- **Test Browser Notification** - Tests local notifications
- **Clear Logs** - Clears the log area

---

### Method 3: Database Verification

Check database state and user subscriptions.

**Check all users:**
```bash
php php/src/check-push-database.php
```

**Check specific user:**
```bash
php php/src/check-push-database.php 1
```

**What it shows:**
1. Database tables status
2. Statistics (total subscriptions, users, preferences)
3. List of all users with subscriptions
4. Detailed user info (if user ID provided):
   - User details
   - Active subscriptions
   - Notification preferences
   - Test readiness status
   - Recommendations
5. Recent subscriptions

**Expected output:**
```
============================================================
PUSH NOTIFICATION DATABASE CHECKER
============================================================

------------------------------------------------------------
1. Checking Database Tables
------------------------------------------------------------
✓ Table 'push_subscriptions' exists
✓ Table 'push_preferences' exists
✓ Table 'users' exists

------------------------------------------------------------
2. Database Statistics
------------------------------------------------------------
  Total push subscriptions: 3
  Users with subscriptions: 2
  Users with preferences: 2
  Chat enabled: 2
  Auction enabled: 2
  Order enabled: 1

------------------------------------------------------------
4. Detailed Check for User ID: 1
------------------------------------------------------------
✓ User found: john_doe (john@example.com)

Push Subscriptions:
✓   Subscription 1
      ID: 5
      Endpoint: https://fcm.googleapis.com/fcm/send/abc123...
      Created: 2025-12-08 10:30:00

Notification Preferences:
    Chat: ENABLED
    Auction: ENABLED
    Order: ENABLED
    Last updated: 2025-12-08 10:35:00

Test Readiness:
✓   User has active subscriptions
✓   Chat notifications: ENABLED
      ✓ Ready to receive chat notifications
✓   Auction notifications: ENABLED
      ✓ Ready to receive auction notifications
✓   Order notifications: ENABLED
      ✓ Ready to receive order notifications

Recommendations:
✓   User is ready to receive push notifications!
    You can test by running:
      php test-push-notification.php
    Or open test-push-notification.html in browser
```

---

### Method 4: API Endpoint Testing

Test via direct API calls using curl or Postman.

**Chat Notification:**
```bash
curl -X POST http://localhost/api/push/send-chat \
  -H "Content-Type: application/json" \
  -d '{
    "recipientUserId": 1,
    "senderName": "Test User",
    "message": "Hello! This is a test notification",
    "storeId": 1,
    "buyerId": 2
  }'
```

**Auction Notification (Outbid):**
```bash
curl -X POST http://localhost/api/push/send-auction \
  -H "Content-Type: application/json" \
  -d '{
    "recipientUserId": 1,
    "type": "outbid",
    "productName": "Vintage Camera",
    "auctionId": 5,
    "amount": 250000
  }'
```

**Auction Notification (Win):**
```bash
curl -X POST http://localhost/api/push/send-auction \
  -H "Content-Type: application/json" \
  -d '{
    "recipientUserId": 1,
    "type": "win",
    "productName": "Vintage Camera",
    "auctionId": 5,
    "amount": 250000
  }'
```

**Auction Notification (Ending Soon):**
```bash
curl -X POST http://localhost/api/push/send-auction \
  -H "Content-Type: application/json" \
  -d '{
    "recipientUserId": 1,
    "type": "ending_soon",
    "productName": "Vintage Camera",
    "auctionId": 5,
    "amount": 250000,
    "minutesLeft": 5
  }'
```

**Order Notification:**
```bash
curl -X POST http://localhost/api/push/send-order \
  -H "Content-Type: application/json" \
  -d '{
    "recipientUserId": 1,
    "orderId": 10,
    "status": "approved",
    "additionalInfo": "Your order will be processed soon"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Notification sent"
}
```

---

## 🔍 How sendToUser Works

Understanding the function flow helps with debugging:

```php
// From PushNotificationHelper.php line 37
public function sendToUser(int $userId, array $payload, string $notificationType = 'chat'): bool
```

**Execution Flow:**

1. **Check Preferences** (line 39)
   - Queries `push_preferences` table
   - Checks if notification type is enabled
   - Returns `false` if disabled

2. **Get Subscriptions** (line 45)
   - Queries `push_subscriptions` table
   - Gets all active subscriptions for user
   - Returns `false` if no subscriptions

3. **Send to Each Subscription** (line 53-82)
   - Loops through all user subscriptions
   - Creates Subscription object
   - Sends notification via WebPush
   - Handles expired subscriptions

4. **Return Result**
   - Returns `true` if at least one send succeeded
   - Returns `false` if all sends failed

**Log Messages:**
```
"Push notification disabled for user X, type: Y"
  → User disabled this notification type in preferences

"No push subscriptions found for user X"
  → User hasn't subscribed to push notifications

"Push notification failed: [reason]"
  → Notification send failed (check VAPID keys)

"Removed expired subscription: X"
  → Old subscription was automatically removed
```

---

## 📊 Monitoring & Debugging

### Check PHP Error Logs

**Windows (local PHP):**
```bash
Get-Content C:\php\logs\php_errors.log -Wait -Tail 50
```

**Docker:**
```bash
docker-compose logs -f php
```

**What to look for:**
- `WARNING: VAPID keys not set` - VAPID keys not configured
- `Push notification disabled` - User disabled notification type
- `No push subscriptions found` - User not subscribed
- `Push notification failed` - Send failed (check reason)
- `Removed expired subscription` - Old subscription cleaned up

### Browser DevTools

**Console:**
```javascript
// Check subscription status
navigator.serviceWorker.ready.then(reg => {
  reg.pushManager.getSubscription().then(sub => {
    console.log('Subscription:', sub);
    if (sub) {
      console.log('Endpoint:', sub.endpoint);
      console.log('Keys:', sub.toJSON().keys);
    }
  });
});

// Test local notification
new Notification('Test', {
  body: 'Testing notifications',
  icon: '/icon.png'
});
```

**Application Tab:**
- Service Workers - Check status
- Storage > IndexedDB - Check stored data
- Manifest - Check app manifest

**Network Tab:**
- Monitor `/api/push/send-*` requests
- Check request/response payloads
- Look for failed requests

---

## 🐛 Troubleshooting

### Issue: "No push subscriptions found"

**Cause:** User hasn't subscribed to push notifications

**Solution:**
1. Open app in browser
2. Allow notification permission when prompted
3. Go to Profile/Settings
4. Enable push notifications
5. Verify in database:
   ```sql
   SELECT * FROM push_subscriptions WHERE user_id = 1;
   ```

---

### Issue: "VAPID keys not set"

**Cause:** Environment variables not configured

**Solution:**
1. Generate VAPID keys:
   ```bash
   npm install -g web-push
   web-push generate-vapid-keys
   ```

2. Set environment variables:
   ```bash
   # Windows
   set VAPID_PUBLIC_KEY=your_public_key
   set VAPID_PRIVATE_KEY=your_private_key
   set VAPID_SUBJECT=mailto:your-email@example.com

   # Linux/Mac
   export VAPID_PUBLIC_KEY=your_public_key
   export VAPID_PRIVATE_KEY=your_private_key
   export VAPID_SUBJECT=mailto:your-email@example.com
   ```

3. Or add to `.env` file (if using docker-compose)

4. Restart PHP server

---

### Issue: "Push notification disabled for user"

**Cause:** User disabled this notification type in preferences

**Solution:**
1. Check user preferences:
   ```sql
   SELECT * FROM push_preferences WHERE user_id = 1;
   ```

2. Enable the notification type:
   ```sql
   UPDATE push_preferences
   SET chat_enabled = 1, auction_enabled = 1, order_enabled = 1
   WHERE user_id = 1;
   ```

3. Or enable via frontend settings page

---

### Issue: Notification not appearing in browser

**Possible Causes:**
1. Browser permission denied
2. Service worker not active
3. User on the page notification links to
4. Browser focus/visibility issues

**Solutions:**

**Check permission:**
- Click lock icon in address bar
- Change notification to "Allow"
- Reload page

**Check service worker:**
- DevTools > Application > Service Workers
- Should show "activated and running"
- Click "Update" if needed

**Check subscription:**
```bash
php php/src/check-push-database.php 1
```

**Test local notification:**
```javascript
new Notification('Test', { body: 'Testing' });
```

---

### Issue: "Push notification failed"

**Possible Causes:**
1. VAPID keys mismatch
2. Expired subscription
3. Network issues
4. Invalid endpoint

**Solutions:**

1. **Check VAPID keys match:**
   - Frontend: Check `.env` file `VITE_VAPID_PUBLIC_KEY`
   - Backend: Check environment `VAPID_PUBLIC_KEY`
   - They must be identical

2. **Check PHP logs for specific error:**
   ```bash
   tail -f /path/to/php/error.log
   ```

3. **Resubscribe:**
   - Unsubscribe via frontend
   - Clear browser data
   - Resubscribe

4. **Check endpoint validity:**
   ```sql
   SELECT endpoint FROM push_subscriptions WHERE user_id = 1;
   ```

---

### Issue: Notification sends but user doesn't see it

**Possible Causes:**
1. Do Not Disturb mode enabled
2. Notification center dismissed
3. Browser in background
4. OS notification settings

**Solutions:**
1. Check OS notification settings
2. Disable Do Not Disturb
3. Check notification center/action center
4. Try different browser

---

## ✅ Testing Checklist

Use this checklist for comprehensive testing:

### Initial Setup
- [ ] VAPID keys generated
- [ ] Environment variables set
- [ ] PHP dependencies installed (`composer install`)
- [ ] Database tables created
- [ ] Service worker registered

### User Setup
- [ ] User created in database
- [ ] User logged in to app
- [ ] Notification permission granted
- [ ] User subscribed to push notifications
- [ ] Subscription visible in database

### Test Each Notification Type

**Chat Notification:**
- [ ] Send test chat notification
- [ ] Notification appears
- [ ] Click opens chat page
- [ ] Correct sender name shown
- [ ] Message preview visible

**Auction Notification - Outbid:**
- [ ] Send outbid notification
- [ ] Notification appears
- [ ] Shows product name and amount
- [ ] Click opens auction page

**Auction Notification - Win:**
- [ ] Send win notification
- [ ] Notification appears
- [ ] Shows congratulations message
- [ ] Click opens auction page

**Auction Notification - Ending Soon:**
- [ ] Send ending soon notification
- [ ] Notification appears
- [ ] Shows minutes remaining
- [ ] Click opens auction page

**Order Notification:**
- [ ] Send order approved notification
- [ ] Send order rejected notification
- [ ] Send order on_delivery notification
- [ ] Send order received notification
- [ ] All notifications appear correctly
- [ ] Click opens order page

### Preference Testing
- [ ] Disable chat notifications
- [ ] Verify chat notifications blocked
- [ ] Re-enable and verify working
- [ ] Test with auction disabled
- [ ] Test with order disabled
- [ ] Test with all disabled

### Edge Cases
- [ ] Test with invalid user ID
- [ ] Test with user without subscription
- [ ] Test with expired subscription
- [ ] Test with invalid VAPID keys
- [ ] Test with empty payload

---

## 📈 Success Criteria

Your push notifications are working correctly if:

1. ✅ `test-push-notification.php` shows all checks passed
2. ✅ Notifications appear in browser
3. ✅ Clicking notification navigates to correct page
4. ✅ All notification types work (chat, auction, order)
5. ✅ Preferences are respected (disabled types don't send)
6. ✅ No errors in PHP logs
7. ✅ Database shows active subscriptions
8. ✅ API endpoints return `{"success": true}`

---

## 📚 Related Files

- [PushNotificationHelper.php](php/src/app/helper/PushNotificationHelper.php) - Main notification logic
- [PushNotificationSendController.php](php/src/app/controller/PushNotificationSendController.php) - API endpoints
- [test-push-notification.php](php/src/test-push-notification.php) - CLI test script
- [test-push-notification.html](php/src/test-push-notification.html) - Browser test UI
- [check-push-database.php](php/src/check-push-database.php) - Database checker
- [PUSH_NOTIFICATIONS_SETUP.md](PUSH_NOTIFICATIONS_SETUP.md) - Complete setup guide

---

## 🆘 Need Help?

If you're still having issues:

1. Run all diagnostic scripts:
   ```bash
   php php/src/check-push-database.php 1
   php php/src/test-push-notification.php
   ```

2. Check all logs:
   - PHP error logs
   - Browser console
   - Network requests

3. Verify configuration:
   - VAPID keys
   - Database connection
   - User subscriptions

4. Try with a fresh browser profile to eliminate caching issues

5. Test in different browsers (Chrome recommended for development)

---

**Happy Testing! 🚀**

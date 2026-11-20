/**
 * Soun — mail relay for website forms (Google Apps Script, runs under the campaign Google account).
 *
 * Why: campaign mail is on Google Workspace (MX → Google), so the Cloudflare Worker cannot send
 * mail itself. The Worker POSTs each "initiative" submission here and this script emails it to
 * the campaign inbox with MailApp. Nothing else is stored here.
 *
 * Setup (once, signed in as campaign@soun4sy.online):
 *  1. script.google.com → New project → paste this file.
 *  2. Project Settings → Script properties → add SECRET = a long random string.
 *  3. Deploy → New deployment → type "Web app" → Execute as: Me → Who has access: Anyone → Deploy,
 *     authorise MailApp, and copy the Web app URL (ends with /exec).
 *  4. In Cloudflare (Workers → soun-site → Settings → Variables and Secrets) add two secrets,
 *     for Production and for Preview: MAIL_WEBHOOK_URL = the /exec URL, MAIL_WEBHOOK_SECRET = the same SECRET.
 */
var TO = 'campaign@soun4sy.online';

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out_('bad request'); }
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret || d.secret !== secret) return out_('forbidden');
  var opts = { to: TO, subject: String(d.subject || '[صون] مساهمة جديدة').slice(0, 200), body: String(d.text || '').slice(0, 20000), name: 'موقع صون' };
  if (d.replyTo && /^\S+@\S+\.\S+$/.test(d.replyTo)) opts.replyTo = d.replyTo;
  MailApp.sendEmail(opts);
  return out_('ok');
}

function out_(s) { return ContentService.createTextOutput(s); }

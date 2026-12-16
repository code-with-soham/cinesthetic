// The artwork is optional. All essential content is live text, including leading zeroes.
export function verificationEmail(code) {
  if (!/^\d{6}$/.test(code)) throw new Error("Invalid verification code format");
  const artwork = "https://cinesthetic.vercel.app/cinema-mail.jpg";
  const subject = "Your CINESTHETIC verification code";
  const text = "Your CINESTHETIC code is " + code + ". It expires in five minutes. Never share it with anyone. Ignore this email if you did not request it.";
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${subject}</title>
  <style>
    @media only screen and (max-width:520px) {
      .outer {padding:12px 6px!important}
      .banner {padding:16px 18px!important}
      .heading {font-size:26px!important;line-height:27px!important;padding-top:15px!important}
      .content {padding:24px 18px!important}
      .code {font-size:35px!important;letter-spacing:5px!important;padding-left:5px!important}
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f3f1fa;font-family:Arial,Helvetica,sans-serif">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">Use this one-time code within five minutes. Never share it with anyone.${"&zwnj;&nbsp;".repeat(60)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f3f1fa">
    <tr><td align="center" class="outer" style="padding:32px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:552px;border-radius:22px;overflow:hidden;border:1px solid #e7e2f0">
        <tr>
          <td class="banner" bgcolor="#16092d" background="${artwork}" style="padding:26px 32px;background-image:url('${artwork}');background-size:cover;background-position:center center;background-repeat:no-repeat;border-radius:21px 21px 0 0">
            <table role="presentation" cellpadding="0" cellspacing="0">
              <tr>
                <td width="28" height="28" align="center" bgcolor="#ff6329" style="border-radius:8px;color:#170c27;font:bold 19px/28px Arial,sans-serif">C</td>
                <td style="padding-left:9px;font:bold 14px Arial,sans-serif;letter-spacing:0.6px;color:#ffffff">CINESTHETIC</td>
              </tr>
            </table>
            <div class="heading" style="font:bold 38px/39px Arial,sans-serif;color:#ffffff;letter-spacing:-1.3px;padding-top:24px">Verify your<br>email<span style="color:#ff7137">.</span></div>
          </td>
        </tr>
        <tr><td class="content" style="padding:28px 32px 26px">
          <p style="margin:0 0 22px;font:16px/24px Arial,sans-serif;color:#372f48;text-align:center">Enter this code in CINESTHETIC to continue.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fff0e6" style="border-radius:16px">
            <tr><td colspan="3" align="center" style="padding:22px 0 0;font:bold 11px/16px Arial,sans-serif;color:#ac3b12;letter-spacing:2px">ONE-TIME CODE</td></tr>
            <tr><td colspan="3" align="center" class="code" dir="ltr" style="padding:6px 0 14px 10px;letter-spacing:10px;font:bold 46px/56px Arial,sans-serif;color:#231337;white-space:nowrap">${code}</td></tr>
            <tr>
              <td width="10" height="20" bgcolor="#ffffff" style="border-radius:0 10px 10px 0;font-size:0"></td>
              <td style="padding:0 9px"><div style="height:0;border-top:2px dashed #efc5ad;font-size:0;line-height:0"></div></td>
              <td width="10" height="20" bgcolor="#ffffff" style="border-radius:10px 0 0 10px;font-size:0"></td>
            </tr>
            <tr><td colspan="3" align="center" style="padding:6px 0 19px;color:#6a361f;font:14px/20px Arial,sans-serif">Expires in <strong>5 minutes</strong></td></tr>
          </table>
          <p style="margin:24px 0 5px;text-align:center;color:#211a32;font:bold 15px/22px Arial,sans-serif">Never share this code with anyone.</p>
          <p style="margin:0;text-align:center;color:#645d74;font:14px/21px Arial,sans-serif">If you didn’t request it, you can ignore this email.</p>
        </td></tr>
        <tr><td style="padding:0">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td bgcolor="#ff6d29" height="5" width="33%" style="font-size:0"></td>
            <td bgcolor="#ed3a79" width="34%" style="font-size:0"></td>
            <td bgcolor="#713de7" width="33%" style="font-size:0"></td>
          </tr></table>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  return { subject, text, html };
}

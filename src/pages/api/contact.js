import { Resend } from "resend";
import { RESEND_API_KEY, CONTACT_TO_EMAIL } from "astro:env/server";

export const prerender = false;

function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

        return entities[character];
    });
}

export async function POST({ request, redirect }) {
    let formData;

    try {
        formData = await request.formData();
    } catch (error) {
        console.error("Could not read contact form data", error);
        return redirect("/error", 303);
    }

    if (formData.get("website")) {
        return redirect("/thanks", 303);
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
        !name ||
        !emailLooksValid ||
        !message ||
        name.length > 100 ||
        email.length > 254 ||
        message.length > 2000
    ) {
        return redirect("/error", 303);
    }

    const apiKey = String(RESEND_API_KEY ?? "").trim();
    const recipients = String(CONTACT_TO_EMAIL ?? "")
        .split(",")
        .map((recipient) => recipient.trim())
        .filter(Boolean);
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message);

    if (!apiKey || recipients.length === 0) {
        console.error("Missing RESEND_API_KEY or CONTACT_TO_EMAIL");
        return redirect("/error", 303);
    }

    try {
        const resend = new Resend(apiKey);
        const { error } = await resend.emails.send({
            from: "Website Contact <onboarding@resend.dev>",
            to: recipients,
            replyTo: email,
            subject: "New website contact message",
            text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
            html: `
                <!doctype html>
                <html lang="en">
                    <head>
                        <meta charset="utf-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1">
                        <title>New website contact message</title>
                    </head>
                    <body style="margin:0;padding:32px 16px;background-color:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:20px;overflow:hidden;">
                            <tr>
                                <td style="padding:28px 32px;background-color:#0f172a;">
                                    <p style="margin:0 0 8px;color:#f87171;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">Silava · Website contact</p>
                                    <h1 style="margin:0;color:#ffffff;font-size:24px;line-height:1.3;">You have a new message</h1>
                                    <p style="margin:10px 0 0;color:#cbd5e1;font-size:14px;line-height:1.6;">Someone sent a message through your website contact form.</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:28px 32px;">
                                    <p style="margin:0 0 6px;color:#64748b;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">From</p>
                                    <p style="margin:0;color:#0f172a;font-size:16px;font-weight:bold;line-height:1.5;">${safeName}</p>
                                    <p style="margin:2px 0 24px;font-size:14px;line-height:1.5;"><a href="mailto:${safeEmail}" style="color:#1d4ed8;text-decoration:none;">${safeEmail}</a></p>
                                    <p style="margin:0 0 10px;color:#64748b;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">Message</p>
                                    <div style="padding:16px 18px;background-color:#f8fafc;border-left:4px solid #1d4ed8;border-radius:8px;color:#334155;font-size:15px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;">${safeMessage}</div>
                                    <p style="margin:24px 0 0;color:#64748b;font-size:13px;line-height:1.6;">You can reply directly to this email to respond to ${safeName}.</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:16px 32px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;">Sent from the Mycca Silava website</td>
                            </tr>
                        </table>
                    </body>
                </html>
            `,
        });

        if (error) {
            console.error("Resend could not send contact email", error);
            return redirect("/error", 303);
        }
    } catch (error) {
        console.error("Resend contact request failed", error);
        return redirect("/error", 303);
    }

    return redirect("/thanks", 303);
}
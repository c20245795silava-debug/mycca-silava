import { Resend } from "resend";
import { RESEND_API_KEY, CONTACT_TO_EMAIL } from "astro:env/server";

export const prerender = false;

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
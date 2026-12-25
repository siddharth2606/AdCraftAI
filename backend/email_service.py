
import os
import smtplib
from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()


def send_confirmation_email(client_email, client_name):

    sender_email = os.getenv("EMAIL_ADDRESS")
    sender_password = os.getenv("EMAIL_PASSWORD")

    if not sender_email or not sender_password:
        raise ValueError("Email credentials are missing in .env")

    message = EmailMessage()

    message["Subject"] = "Your Advertisement Request Has Been Confirmed"
    message["From"] = sender_email
    message["To"] = client_email

    message.set_content(f"""
Hello {client_name},

Your advertisement request has been successfully confirmed.

We have received your requirements and will get in touch with you regarding the next steps.

Thank you for choosing AdCraftAI!

Regards,
AdCraftAI Team
""")

    with smtplib.SMTP("smtp.gmail.com", 587) as server:
        server.starttls()
        server.login(sender_email, sender_password)
        server.send_message(message)

    return True

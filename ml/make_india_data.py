"""Generate a synthetic set of Indian-context SMS / WhatsApp messages.

The public UCI SMS Spam Collection is UK-centric (2012). To teach the model the
scam patterns common in India today (KYC, UPI refund, electricity bill, part-time
job tasks, courier/"digital arrest", loan apps), we generate messages from
hand-written templates with random fillers. Each row keeps its template id so the
train/test split can hold out whole templates and avoid leakage.
"""
import csv
import random

random.seed(42)

BANKS = ["SBI", "HDFC", "ICICI", "Axis", "PNB", "Kotak", "Bank of Baroda", "Canara"]
APPS = ["Paytm", "PhonePe", "GPay", "BHIM"]
NAMES = ["Rahul", "Priya", "Amit", "Neha", "Rohit", "Anjali", "Vikas", "Pooja", "Sandeep", "Kiran"]
CITIES = ["Patna", "Delhi", "Mumbai", "Pune", "Bangalore", "Kolkata", "Lucknow"]
COURIERS = ["FedEx", "DHL", "Blue Dart", "India Post"]
SHORT = ["bit.ly", "tinyurl.com", "cutt.ly", "rb.gy", "is.gd"]
SHOPS = ["Amazon", "Flipkart", "Myntra", "Meesho", "Swiggy", "Zomato"]


def amt():
    return random.choice(["Rs.", "Rs ", "INR ", "₹"]) + str(random.choice([499, 999, 1500, 2499, 4999, 9800, 15000, 25000, 49999, 120000]))


def link():
    tok = "".join(random.choices("abcdefghijkmnpqrstuvwxyz23456789", k=random.randint(5, 8)))
    return random.choice(["http://", "https://", ""]) + random.choice(SHORT) + "/" + tok


def phone():
    return str(random.choice([6, 7, 8, 9])) + "".join(random.choices("0123456789", k=9))


def upi():
    return random.choice(NAMES).lower() + str(random.randint(10, 999)) + "@" + random.choice(["ybl", "okaxis", "paytm", "oksbi", "upi"])


def otp():
    return str(random.randint(100000, 999999))


def date():
    return f"{random.randint(1, 28):02d}-{random.randint(1, 12):02d}-2026"


SCAM = [
    lambda: f"Dear customer your {random.choice(BANKS)} account will be blocked today. Update your KYC immediately: {link()}",
    lambda: f"Your {random.choice(BANKS)} KYC has expired. Your account is suspended. Click {link()} to update PAN and Aadhaar within 24 hrs",
    lambda: f"Dear user, your electricity connection will be disconnected tonight at 9.30 PM because previous month bill was not updated. Contact electricity officer {phone()}",
    lambda: f"Dear consumer your power will be cut today. Please call our officer immediately {phone()} to avoid disconnection. Bijli vibhag",
    lambda: f"Congratulations! You have won {amt()} in {random.choice(APPS)} lucky draw. Claim your prize now {link()}",
    lambda: f"You are selected for KBC lottery prize of {amt()}. To claim call {phone()} and pay processing fee",
    lambda: f"Part time job offer! Earn {amt()} daily from home by liking YouTube videos. No experience needed. WhatsApp {phone()}",
    lambda: f"Hello, I am HR from {random.choice(SHOPS)}. We are hiring part time work from home, salary {amt()} per day. Reply YES to join telegram task group",
    lambda: f"Your {random.choice(COURIERS)} parcel contains illegal items and drugs. Mumbai police case registered. Press 1 to talk to officer or call {phone()}",
    lambda: f"This is CBI cyber cell. Your Aadhaar is linked to money laundering case. You are under digital arrest, do not disconnect video call",
    lambda: f"{amt()} has been credited by mistake to your account. Please refund to {upi()} immediately or account will be frozen",
    lambda: f"Bhai galti se {amt()} aapke {random.choice(APPS)} pe chala gaya, please wapas bhej do {upi()} urgent hai",
    lambda: f"Instant loan approved {amt()} without documents. Low interest. Download app now {link()}",
    lambda: f"Your income tax refund of {amt()} is approved. Verify your bank account details here {link()} to receive the amount",
    lambda: f"Invest {amt()} in crypto trading and get double return in 7 days guaranteed. Join our VIP group {link()}",
    lambda: f"Your SIM card will be deactivated in 2 hours due to incomplete eKYC. Call {phone()} now",
    lambda: f"Dear customer share the OTP {otp()} sent to you to receive your cashback of {amt()} from {random.choice(APPS)}",
    lambda: f"Your {random.choice(SHOPS)} order could not be delivered due to incomplete address. Update here {link()} and pay {amt()} redelivery fee",
    lambda: f"Aapka {random.choice(BANKS)} account aaj band ho jayega. Turant KYC update kare {link()}",
    lambda: f"Aapne {amt()} jeeta hai! Inaam lene ke liye processing fee bhejein {upi()}",
    lambda: f"Final notice: your PAN card will be blocked. Link PAN with Aadhaar now {link()} or pay penalty {amt()}",
    lambda: f"Your credit card reward points worth {amt()} expire today. Redeem now {link()}",
    lambda: f"Hi I am {random.choice(NAMES)}, your old friend. I am stuck at airport, please send {amt()} urgently to {upi()} will return tomorrow",
    lambda: f"Work from home opportunity! Rate hotels on Google and earn {amt()} per task. Contact on telegram now",
    lambda: f"URGENT: your {random.choice(APPS)} wallet is on hold. Verify identity at {link()} within 30 minutes",
    lambda: f"Mom I lost my phone, this is my new number. Please send {amt()} to {upi()}, very urgent, will explain later",
    lambda: f"Dear customer you have a pending collect request of {amt()}. Enter UPI PIN to receive money",
    lambda: f"Traffic challan of {amt()} is pending against your vehicle. Pay now to avoid court case {link()}",
    lambda: f"Your gas connection subsidy of {amt()} is pending. Fill details on {link()} today",
    lambda: f"Customs department: your international parcel is seized. Pay clearance fee {amt()} to {upi()} to release",
    lambda: f"Get guaranteed IPO allotment and 300% returns. Limited seats, join WhatsApp group now {link()}",
    lambda: f"Your Netflix subscription has expired. Update payment details to continue {link()}",
    lambda: f"Aapka bijli bill baaki hai, aaj raat connection kaat diya jayega. Officer se baat kare {phone()}",
    lambda: f"Ghar baithe kamaye {amt()} roz. Sirf mobile chahiye. Abhi WhatsApp kare {phone()}",
    lambda: f"Dear user your Aadhaar is misused for SIM cards. Call TRAI officer {phone()} immediately or face legal action",
    lambda: f"Last chance! Your account is selected for a free iPhone. Pay only delivery charge {amt()} {link()}",
    lambda: f"Scholarship of {amt()} sanctioned for you. Share your bank details and OTP to receive it",
    lambda: f"I am army officer posted in {random.choice(CITIES)}, want to buy your item, send QR code and I will pay {amt()}",
]

HAM = [
    lambda: f"{otp()} is your OTP for login to {random.choice(BANKS)} NetBanking. Do not share it with anyone. Bank never asks for OTP.",
    lambda: f"Rs.{random.randint(50, 5000)}.00 debited from A/c XX{random.randint(1000, 9999)} on {date()} to {random.choice(SHOPS)}. Not you? Call {random.choice(BANKS)} customer care.",
    lambda: f"Your {random.choice(SHOPS)} order has been shipped and will be delivered by {date()}.",
    lambda: f"Your order from {random.choice(['Swiggy', 'Zomato'])} is on the way. Delivery partner {random.choice(NAMES)} will reach in {random.randint(10, 40)} minutes.",
    lambda: f"Hey {random.choice(NAMES)}, are we meeting at the library at {random.randint(4, 8)} pm today?",
    lambda: f"Bhai kal class hai kya? Notes bhej dena please",
    lambda: f"Mummy ne bola ghar jaldi aana, khana ban gaya hai",
    lambda: f"Reminder: your electricity bill of Rs.{random.randint(300, 3000)} is due on {date()}. Pay on the official app or website.",
    lambda: f"Dear student, mid semester exams start from {date()}. Check the timetable on the institute portal.",
    lambda: f"Happy birthday {random.choice(NAMES)}! Have a great year ahead",
    lambda: f"Sent the money for the trip, check your {random.choice(APPS)}. Rs {random.randint(200, 2000)} for my share",
    lambda: f"Train {random.randint(12000, 22999)} to {random.choice(CITIES)} is running late by {random.randint(10, 120)} minutes.",
    lambda: f"Your appointment with Dr. {random.choice(NAMES)} is confirmed for {date()} at {random.randint(9, 17)}:00.",
    lambda: f"Can you pick up some milk and bread on the way back?",
    lambda: f"Meeting moved to {random.randint(2, 6)} pm, same link as before. Thanks",
    lambda: f"Kal {random.choice(CITIES)} pahunch ke call karta hoon",
    lambda: f"Your Aadhaar update request is being processed. Track status only on the official UIDAI website.",
    lambda: f"Thanks for shopping at {random.choice(SHOPS)}. Rate your experience in the app.",
    lambda: f"Recharge of Rs {random.choice([199, 239, 299, 719])} successful. Validity {random.choice([28, 56, 84])} days.",
    lambda: f"Assignment submission deadline extended to {date()}. Upload on the course page.",
    lambda: f"Bro match dekh raha hai? Kya khela {random.choice(['Kohli', 'Rohit', 'Gill'])} ne",
    lambda: f"I will be late today, traffic is very bad near {random.choice(CITIES)} station",
    lambda: f"Salary of Rs.{random.randint(20000, 90000)} credited to your account XX{random.randint(1000, 9999)}.",
    lambda: f"Your {random.choice(COURIERS)} shipment has been delivered. Thank you.",
    lambda: f"Rs.{random.randint(100, 9000)}.00 credited to your A/c XX{random.randint(1000, 9999)} via UPI from {random.choice(NAMES)}. Avl bal available in app.",
    lambda: f"Your monthly EMI of Rs.{random.randint(1000, 20000)} will be auto debited on {date()}.",
    lambda: f"Interest of Rs.{random.randint(10, 900)} credited to your savings account.",
    lambda: f"Your flight to {random.choice(CITIES)} departs at {random.randint(5, 22)}:{random.choice(['00', '15', '30', '45'])}. Web check-in is open in the airline app.",
    lambda: f"PNR {random.randint(1000000000, 9999999999)} confirmed. Coach B{random.randint(1, 9)}, berth {random.randint(1, 72)}.",
    lambda: f"Fee of Rs.{random.randint(5000, 90000)} received for semester registration. Receipt available on the portal.",
    lambda: f"Hi {random.choice(NAMES)}, sending the photos from the trip tonight",
    lambda: f"Yaar kal ka plan cancel, barish ho rahi hai",
    lambda: f"Doctor ne bola dawai time pe lena, bhool mat jana",
    lambda: f"Your cylinder booking is confirmed. Delivery expected by {date()}.",
    lambda: f"Library book due on {date()}. Please return or renew it at the counter.",
    lambda: f"Team standup at {random.randint(9, 11)} am tomorrow, please update the tracker before that",
    lambda: f"Your {random.choice(APPS)} payment of Rs {random.randint(20, 900)} to {random.choice(NAMES)} was successful.",
    lambda: f"Placement talk by {random.choice(SHOPS)} on {date()} at the auditorium. Registered students only.",
]


def main(n_per_template=50):
    rows = []
    for label, temps in (("scam", SCAM), ("safe", HAM)):
        for tid, t in enumerate(temps):
            for _ in range(n_per_template):
                rows.append((label, f"{label}-{tid}", t()))
    with open("india_synthetic.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["label", "template", "text"])
        w.writerows(rows)
    print(len(rows), "rows")


if __name__ == "__main__":
    main()

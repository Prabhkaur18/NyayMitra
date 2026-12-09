"""Load sample lawyers. Run once:  python seed.py
Sample lawyers are fictional. Fees are placeholders you can change below."""
import os

from dotenv import load_dotenv

load_dotenv()

from auth import hash_password  # noqa: E402
from db import Base, SessionLocal, engine  # noqa: E402
from models import Lawyer, User  # noqa: E402

SAMPLES = [
    # name, email, category, practice areas, languages, city, online, fee, bio
    ("Adv. A. Verma", "a.verma@nyaymitra.demo", "Property", "Property, Rental, Deposits, Agreements", "Hindi, English", "Delhi", True, 299, "Helps tenants and landlords with security deposits, rental agreements and eviction notices."),
    ("Adv. S. Kapoor", "s.kapoor@nyaymitra.demo", "Property", "Property, Property disputes", "English, Punjabi", "Chandigarh", False, 499, "Handles property title and boundary disputes."),
    ("Adv. R. Nair", "r.nair@nyaymitra.demo", "Property", "Property, Rental agreements", "English, Hindi", "Kochi", True, 349, "Drafts and reviews rental and lease agreements."),
    ("Adv. M. Iyer", "m.iyer@nyaymitra.demo", "Family", "Family, Divorce, Custody", "English, Tamil", "Chennai", True, 599, "Advises on divorce, maintenance and child custody."),
    ("Adv. P. Singh", "p.singh@nyaymitra.demo", "Criminal", "Criminal, Bail, FIR", "Hindi, English", "Lucknow", True, 699, "Assists with FIRs, bail and criminal complaints."),
    ("Adv. N. Gupta", "n.gupta@nyaymitra.demo", "Consumer", "Consumer, Refunds, Defective goods", "Hindi, English", "Noida", True, 249, "Helps with refunds, defective products and service complaints."),
    ("Adv. T. Das", "t.das@nyaymitra.demo", "Cyber", "Cyber, Online fraud, Harassment", "English, Bengali", "Kolkata", False, 549, "Advises on online fraud and cyber harassment."),
    ("Adv. K. Rao", "k.rao@nyaymitra.demo", "Employment", "Employment, Salary dues, Dismissal", "English, Telugu", "Hyderabad", True, 449, "Advises on unpaid salary and wrongful dismissal."),
]


def run() -> int:
    Base.metadata.create_all(engine)
    password = os.getenv("DEMO_LAWYER_PASSWORD") or "demo-password-change-me"
    added = 0
    with SessionLocal() as db:
        for name, email, cat, areas, langs, city, online, fee, bio in SAMPLES:
            if db.query(User).filter(User.email == email).first():
                continue
            user = User(name=name, email=email, password_hash=hash_password(password), role="lawyer")
            db.add(user)
            db.flush()
            db.add(Lawyer(user_id=user.id, bar_council_no="SAMPLE", category=cat, practice_areas=areas,
                          languages=langs, city=city, bio=bio, fee=fee, is_online=online,
                          verified=True, is_sample=True))
            added += 1
        db.commit()
    return added


if __name__ == "__main__":
    print(f"Added {run()} sample lawyers")


import re
from urllib.parse import urlparse

import tldextract
from rapidfuzz.fuzz import ratio

from bank_data import BANKS


# Extract domain components without downloading a suffix list
extractor = tldextract.TLDExtract(suffix_list_urls=())


# 1. Extract domain from URL
def extract_domain(url):

    url = url.strip()

    if not url:
        raise ValueError("URL cannot be empty")

    if "://" not in url:
        url = "https://" + url

    parsed = urlparse(url)

    if parsed.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS are supported")

    if not parsed.hostname:
        raise ValueError("Invalid URL")

    try:
        domain = parsed.hostname.encode("idna").decode("ascii")
    except UnicodeError:
        raise ValueError("Invalid domain")

    domain = domain.lower().rstrip(".")

    if len(domain) > 253 or "." not in domain:
        raise ValueError("Invalid domain")

    labels = domain.split(".")

    for label in labels:

        if (
            not label
            or len(label) > 63
            or not re.fullmatch(
                r"[a-z0-9](?:[a-z0-9-]*[a-z0-9])?",
                label
            )
        ):
            raise ValueError("Invalid domain structure")

    return domain


# 2. Check official bank domain
def check_official_domain(domain):

    for bank_name, official_domains in BANKS.items():

        for official in official_domains:

            if domain == official or domain.endswith("." + official):
                return bank_name, True

    return None, False

# 3. Find similar bank domains using Levenshtein similarity

# 3. Find similar bank domains
def find_similar_bank(domain):

    parts = extractor(domain)
    domain_name = parts.domain.lower()

    # Split domain into individual words
    tokens = re.split(r"[-_]", domain_name)

    best_bank = None
    best_score = 0

    for bank_name, official_domains in BANKS.items():

        for official in official_domains:

            official_name = extractor(official).domain.lower()

            # Compare complete domain name
            scores = [
                ratio(domain_name, official_name)
            ]

            # Compare individual words
            for token in tokens:

                if token == official_name:
                    scores.append(100)

                elif (
                    len(token) >= 4
                    and official_name.startswith(token)
                ):
                    scores.append(90)

                else:
                    scores.append(ratio(token, official_name))

            similarity = max(scores)

            if similarity > best_score:
                best_score = similarity
                best_bank = bank_name

    return best_bank, best_score


# 4. Suspicious keywords
SUSPICIOUS_KEYWORDS = [
    "secure",
    "login",
    "verify",
    "update",
    "account",
    "banking",
    "signin",
    "support",
    "kyc",
    "password"
]


def check_keywords(domain):

    found_keywords = []

    # Check all parts of the domain
    domain_parts = re.split(r"[.-]", domain.lower())

    for word in SUSPICIOUS_KEYWORDS:

        if word in domain_parts:
            found_keywords.append(word)

    return found_keywords

# 5. Domain structure analysis
def analyse_structure(domain):

    parts = extractor(domain)

    findings = []

    # Check hyphens
    if "-" in parts.domain:
        findings.append("Domain contains hyphens")

    # Check unusually long domain name
    if len(parts.domain) > 20:
        findings.append("Unusually long domain name")

    # Check multiple subdomains
    subdomains = [
        item for item in parts.subdomain.split(".")
        if item and item != "www"
    ]

    if len(subdomains) >= 2:
        findings.append("Multiple subdomains detected")

    return findings

# 6. Calculate risk score
def calculate_risk(domain, similarity, keywords, structure):

    risk_score = 0
    reasons = []

    # Domain similarity scoring
    if similarity >= 90:
        risk_score += 40
        reasons.append("Very high similarity with an official bank domain")

    elif similarity >= 80:
        risk_score += 30
        reasons.append("High similarity with an official bank domain")

    elif similarity >= 70:
        risk_score += 20
        reasons.append("Moderate similarity with an official bank domain")

    # Suspicious keyword scoring
    for word in keywords:
        risk_score += 8
        reasons.append(f"Suspicious keyword detected: {word}")

    # Domain structure scoring
    for finding in structure:

        if "hyphens" in finding:
            risk_score += 8

        elif "Multiple subdomains" in finding:
            risk_score += 8

        elif "long domain" in finding:
            risk_score += 5

        reasons.append(finding)

    # Maximum risk score is 100
    risk_score = min(risk_score, 100)

    # Determine risk level
    if risk_score >= 80:
        risk_level = "CRITICAL"

    elif risk_score >= 60:
        risk_level = "HIGH"

    elif risk_score >= 30:
        risk_level = "MEDIUM"

    else:
        risk_level = "LOW"

    return risk_score, risk_level, reasons

# 7. Main domain scanning function
def scan_domain(url):

    # Extract domain
    domain = extract_domain(url)

    # Check official bank domain
    official_bank, is_official = check_official_domain(domain)

    # Find similar bank
    matched_bank, similarity = find_similar_bank(domain)

    # Check suspicious keywords
    keywords = check_keywords(domain)

    # Analyse domain structure
    structure = analyse_structure(domain)

    # Official domain should not be marked as suspicious
    if is_official:

        return {
            "domain": domain,
            "matched_bank": official_bank,
            "risk_score": 0,
            "risk_level": "LOW",
            "reasons": [
                "Domain matches a registered official bank domain"
            ]
        }

    # Calculate risk score
    risk_score, risk_level, reasons = calculate_risk(
        domain,
        similarity,
        keywords,
        structure
    )

    # Add bank similarity information
    if matched_bank:
        reasons.insert(
            0,
            f"Domain compared with {matched_bank} (similarity: {similarity:.2f}%)"
        )

    else:
        matched_bank = "No bank matched"

    if not reasons:
        reasons.append("No suspicious indicators detected")

    return {
        "domain": domain,
        "matched_bank": matched_bank,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "reasons": reasons
    }

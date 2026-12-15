import re
from collections import Counter

from ..schemas.market import MarketCount, MarketEvidence

SKILLS = {
    "Python": ("python",), "SQL": ("sql",), "Java": ("java",), "JavaScript": ("javascript",),
    "TypeScript": ("typescript",), "C++": ("c++",), "C#": ("c#",), "Go": ("golang", "go programming"),
    "Rust": ("rust",), "React": ("react", "react.js"), "Node.js": ("node.js", "nodejs"),
    "AWS": ("aws", "amazon web services"), "Azure": ("azure",), "GCP": ("gcp", "google cloud"),
    "Docker": ("docker",), "Kubernetes": ("kubernetes", "k8s"), "Terraform": ("terraform",),
    "Git": ("git",), "CI/CD": ("ci/cd", "continuous integration"), "REST APIs": ("rest api", "rest apis", "restful"),
    "GraphQL": ("graphql",), "PostgreSQL": ("postgresql", "postgres"), "Redis": ("redis",),
    "Kafka": ("kafka",), "Spark": ("apache spark", "pyspark"), "Airflow": ("apache airflow", "airflow"),
    "Snowflake": ("snowflake",), "Databricks": ("databricks",), "dbt": ("dbt",),
    "Machine learning": ("machine learning",), "LLMs": ("llm", "llms", "large language models"),
    "RAG": ("rag", "retrieval-augmented generation", "retrieval augmented generation"),
    "PyTorch": ("pytorch",), "TensorFlow": ("tensorflow",), "LangChain": ("langchain",),
    "Power BI": ("power bi",), "Tableau": ("tableau",), "Figma": ("figma",),
}


def extract_skills(description: str, scoped_skills=()) -> list[str]:
    aliases = dict(SKILLS)
    known = {alias.casefold() for group in SKILLS.values() for alias in group}
    aliases.update({name: (name.casefold(),) for name in scoped_skills if name.casefold() not in known})
    return sorted(name for name, terms in aliases.items()
                  if any(re.search(rf"(?<![\w+#]){re.escape(term)}(?![\w+#])", description, re.I) for term in terms))


def skill_frequency(postings: list[MarketEvidence]) -> list[MarketCount]:
    counts = Counter(skill for posting in postings for skill in set(posting.skills))
    return [MarketCount(name=name, count=count) for name, count in sorted(counts.items(), key=lambda item: (-item[1], item[0].casefold()))]

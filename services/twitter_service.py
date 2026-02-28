"""
TruthLens AI – Twitter Service
Fetches recent tweets via Tweepy (Twitter API v2).
"""

import os
import tweepy


def fetch_tweets(query: str, count: int = 5) -> list[str]:
    """
    Fetch recent tweets matching *query*.
    Returns a list of tweet text strings.
    Returns [] silently if the bearer token is missing or the API errors.
    """
    bearer_token = os.environ.get("TWITTER_BEARER_TOKEN", "").strip()
    if not bearer_token:
        return []

    try:
        client = tweepy.Client(bearer_token=bearer_token, wait_on_rate_limit=False)
        response = client.search_recent_tweets(
            query=query,
            max_results=min(max(count, 10), 100),  # API minimum is 10
            tweet_fields=["text"],
        )
        if response.data:
            return [tweet.text for tweet in response.data[:count]]
        return []
    except Exception:
        return []

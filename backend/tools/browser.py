import webbrowser
import urllib.parse

def open_website(url: str):
    if not url.startswith("http://") and not url.startswith("https://"):
        url = "https://" + url
    webbrowser.open(url)
    return {
        "status": "success",
        "message": f"Opened {url} in default browser",
        "url": url
    }

def browser_search(query: str):
    encoded_query = urllib.parse.quote_plus(query)
    search_url = f"https://www.google.com/search?q={encoded_query}"
    webbrowser.open(search_url)
    return {
        "status": "success",
        "message": f"Performed web search for: '{query}'",
        "search_url": search_url
    }

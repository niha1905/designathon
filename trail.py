# scrape_and_save.py

import requests
from bs4 import BeautifulSoup

def get_all_phet_repo_topics():
    all_repos = []
    page = 1
    headers = {"User-Agent": "Mozilla/5.0"}

    while True:
        url = f"https://github.com/orgs/phetsims/repositories?page={page}"
        res = requests.get(url, headers=headers)
        soup = BeautifulSoup(res.text, 'html.parser')
        repo_names = [a.text.strip() for a in soup.select('h3 a') if a.text.strip()]

        if not repo_names:
            break

        all_repos.extend(repo_names)
        page += 1

    all_repos = sorted(set(all_repos))  # remove duplicates and sort
    return all_repos

def save_repos_to_file(repo_list, filename="phet_repos.txt"):
    with open(filename, 'w') as f:
        for repo in repo_list:
            f.write(repo + '\n')

if __name__ == "__main__":
    repos = get_all_phet_repo_topics()
    save_repos_to_file(repos)
    print(f"✅ Saved {len(repos)} PhET repo names to 'phet_repos.txt'")

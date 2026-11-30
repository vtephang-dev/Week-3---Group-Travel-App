# Week 5 Coding Challenge — Submission

## Links
1. GitHub repository: https://github.com/vtephang-dev/Week-3---Group-Travel-App
2. Hosted Vercel app: https://week-3-group-travel-app.vercel.app/
3. Database diagram: https://github.com/vtephang-dev/Week-3---Group-Travel-App/blob/main/docs/database-diagram.md

## Documents
1. Notion — Product Specs (Week 2 MVP, use cases + requirements):
   https://app.notion.com/p/My-Week-2-Coding-Challenge-Product-Specs-Template-e0c328a6376283b8a3b78126fec0f735
2. Notion — Manual test case scenarios (TC-01 and TC-02, on the instructor's Test Case Scenario Template):
   https://agate-clownfish-38a.notion.site/Test-Case-Scenario-Template-428328a6376280dca4fbcae3b6da3bed?source=copy_link
3. Other: Pull request for this work — https://github.com/vtephang-dev/Week-3---Group-Travel-App/pull/18

---

## What I Did

I set up a CI/CD pipeline using GitHub Actions so that the automatic checks run every time I push code. Originally the pipeline only ran for the main branch, so other branches were not being checked. I changed the pipeline so that it is triggered to run on every push to any branch, which ensures my code gets checked early before it reaches main.

There were 5 checks to follow: **Lint** to make sure the code follows the formatting standards, **money test** to ensure the bill-splitting math is correct to the cent, **build and typecheck** to make sure that nothing I changed is broken, **security scan** to make sure there are no known vulnerabilities in the code, and a **skills gate check** that I added to make sure the Claude skill still has the required info in case anyone changes it.

To prove the pipeline worked, I pushed the code and watched all the checks pass as green. I then deliberately broke the bill-splitting math and pushed it so I could see that the pipeline caught it, which showed red for fail. I undid it and reverted back, and it passed as green again.

I also ran two manual tests using the test case scenario template. Since I previously tested the scenarios in last week's homework and had them documented, I used that info to fill in the template. I did have to go back and run a test case scenario live again, because I couldn't remember the exact phrase the app shows when an action is done, such as when a balance is settled. I also learned that I should run a clean test, because it had prior test data from last week which made me think it was a bug when it wasn't — so it's best to always start clean.

## What I Learned

I learned that CI/CD is an automatic helper or robot that checks my code every time I push, to prevent bugs from reaching users. What surprised me the most was during manual testing: the leftover data made me think there was a bug in my app, but as a tester, I hadn't deleted the messy old data. I now know that is something I have to be aware of — the automatic checks test my code, not the live data I enter.

It is important for the pipeline to show red so I don't merge and ship before I fix the code, which prevents bugs from reaching the user. If I did this again, I would continue adding more tests and more test case scenarios, and I will definitely start with clean test data. Automatic checks also help a team working on the same code, because the checks catch a problem before it affects everyone else's work. With multiple people pushing code, a mistake could easily be missed, so the pipeline prevents many mistakes — and bugs — from reaching users.

# Week 4 Coding Challenge — Submission

## Links

1. **My GitHub repository:** https://github.com/vtephang-dev/Week-3---Group-Travel-App
2. **My live app on Vercel:** https://week-3-group-travel-app.vercel.app/
3. **My database diagram:** [docs/database-diagram.md](../docs/database-diagram.md)
4. **My ADR folder:** [docs/adr](../docs/adr)

## Documents

1. **My Notion links:** [Backlog Kanban Board](https://app.notion.com/p/Backlog-Kanban-Board-da2328a63762835a8c1801a377127e7d)
   <!-- Add any other Notion links here -->
2. **Any other document links:**
   - [Database design](../docs/database-design.md)
   - [Architecture overview](../docs/architecture.md)

## What I Did

For this homework, I built my Group Travel App.  With the help of Claude, I followed the build plan, non-functional requirements, technical requirements, and created an architecture decision record.  I dog fed Claude my product specs and my homework assignment and had Claude guide me through each step. I also manually crossed off the checklist in our homework assignment and moved every ticket in the backlog that I worked on with Claude.  I manually tested each ticket to ensure it works for both on the organizer and the member side.  I then made changes based on the result of the test.  There are still a few tickets left in the backlog that will be a part of the AI agent that we will be working on later in this project so that is put on hold, but every ticket has been completed.  I will slowly work on the presentation but I am going to prioritize learning to become a better technical architect and to continue learning the technical side.

## What I Learned

I really wasn't sure what to expect or how my app would look based on being told that we can continue to build even if we skip the prototyping section.  Well, I learned if I want the presentation and function to be a specific way, that creating wireframes and prototypes prior to building with Claude can be really useful and can prevent time on rebuilding.  I'm glad I still took this approach because it was interesting to see how Claude would build the app using epics and features in the backlog.  I can understand how Claude was able to develop screens based on user story, problems to solve, task goals, expected deliverables, use cases to support, scope/definition of done, acceptance criteria, and the technical requirements.  It is all starting to make sense why all those components are so important in order for Claude to build my vision.  I also learned what RLS, ADR, SQL is and the value it brings to the development process.

During the process, I did forget to ensure that Claude uses the skills I added to the repo. Yikes!  I thought Claude would automatically use the skills and realized it wasn't even in the same repo.  I then moved the skills to this repo but then realized I needed to set up a hook for Claude to automatically use the skills. I set up the hook in the end which will now work after starting a new session but lesson learned!

## Before You Submit — Checklist

- [x] The app is live on Vercel and you can sign up as a new person
- [x] The database saves information and reads it back (trips persist across login)
- [x] Row-Level Security is on (each person sees only data for trips they belong to)
- [x] No secret keys are in the GitHub repository
- [x] At least three ADRs in docs/adr (there are 12)
- [x] A database diagram in the docs folder

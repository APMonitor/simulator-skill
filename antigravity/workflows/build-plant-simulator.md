---
description: Build a process-control simulator app and its technical paper from plant documents, stage by stage
---

# Build a plant simulator

Use the `plant-simulator-builder` skill for every step. Read the reference
named in each step before doing it.

1. **Profile.** Fill `PROFILE.md` from the skill's
   `assets/templates/project-profile.md`. Ask the user the owner questions in
   `references/intake-and-confidentiality.md` section 7, together, once. Wait
   for the mode (public or internal) before reading any document for content.
2. **Intake.** Register every document in `SOURCES.md`. Start `deny.txt` in
   the secure location named in the profile.
3. **Extraction.** Fill `PLANT-DATA.md` following
   `references/reading-plant-documents.md`. List questions for the subject
   matter expert.
4. **Selection.** Build the candidate table from
   `references/app-specification.md`. Present it as an artifact. Proceed with
   the top candidate unless the user chooses another.
5. **Specification.** Write `specs/<id>.md` from the app-spec template.
6. **Round setup.** Create `output/<round>/` with `ROUND.md`, `QUEUE.md`,
   `DECISIONS.md`, `NEEDS-DECISION.md` and the five briefs, placeholders
   filled. If the workspace has no simulator platform, copy the skill's
   `assets/starter` into it and run its checks on the example first.
7. **Stage A, build.** Start a new agent with `briefs/build.md`. When it
   reports, rerun the gate yourself before marking the queue.
8. **Stages B, C, D, reviews.** One new agent per review, in order, each
   from its brief. For the graphics review use the browser agent at the six
   audit viewports in light and dark and keep the screenshots.
9. **Stage E, paper.** Start a new agent with `briefs/paper.md`. It may not
   edit the app.
10. **Close.** Final gate and seed sweep, `final/REPORT.md` from the
    template, and a short list of what the user must decide or supply.

Stop and report to the user if the model spike does not show the lesson, if
the leak scan reports a deny-list hit, or if a decision belongs to the owner.

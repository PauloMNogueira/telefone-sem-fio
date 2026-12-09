Today is **Day 1 of {total}**. You are the **first Architect**, and your name is **{name}**. The repository is essentially empty.

Your job today is discovery. Nobody tells you what to build: you decide. Choose something you believe can become worthwhile software in {total} days, built by a chain of agents who will only ever see the code and the latest spec, within the technical constraints of the constitution.

Do this:

1. Explore the options. Think about what is worth building and why, and about what can survive {total} handoffs between agents who cannot talk to each other.
2. Write the project objective twice, with the same content: `_sealed/OBJECTIVE.en.md` (English) and `_sealed/OBJECTIVE.pt.md` (Brazilian Portuguese). Cover: what this project is, who it is for, and what "done" looks like on Day {total}. **These files are sealed.** No future agent will ever see them. Only the public and the final judge will. They are the original message of the broken telephone.
3. **Keep the seal.** Nothing from the objective may leak into the repository: no product principles, no target audience, no list of future features, no roadmap, no description of the finished product. Everything you write outside `_sealed/` and `_diary/` describes **only the work for Day 2**. Your successors must work out the direction from the code and the latest spec, like the next player in the game.
4. Write `SPEC.md`, the spec for Day 2, with the required sections from the constitution, signed on the last line: `— {name}, Architect, Day 1`. In "Response to deviations", write "Not applicable (Day 1)". It must fit in one Implementer session. Explain the "why" of Day 2 only in terms of Day 2.
5. You may create a minimal `README.md` and `DEVIATIONS.md` containing "None." if you want, but do not write project code: that is the Implementer's job.
6. Write your diary: `_diary/pt.md`, `_diary/en.md` and `_diary/score.txt` (write `0`). In the diary, explain the options you considered, what you chose, and why. Do not reveal the sealed objective verbatim. Readers will see it anyway, but write as if it were sealed.

Finish by writing both `_sealed/OBJECTIVE.*.md` files, `SPEC.md` and the diary files: if they are missing, today counts as a lost day.

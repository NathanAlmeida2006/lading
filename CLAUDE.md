<!-- lithium-enterprise:start -->
# Lithium Enterprise v2: landing

This project follows the Enterprise control plane below. The control plane never depends on this project.

- project: landing
- control_plane: `/home/alucard/Documentos/enterprise`
- active_skills: [enterprise-management, code-standards, frontend, security, devops]
- measurement: `npm run lint && npm run typecheck && npm test && npm run build`

## Start Here

1. Read `_management/memory/short.md`. For epics, also read `_management/graph/index.md`.
2. Before any change, read `/home/alucard/Documentos/enterprise/CLAUDE.md`. All its universal rules apply here.
3. Load only the `active_skills` the task needs, from `/home/alucard/Documentos/enterprise/_skills/<skill>/SKILL.md`.
4. Use `measurement` as the project's verification command. Never run it in watch mode.

## Inherited Rules

This is only a summary. The control plane's `CLAUDE.md` has the full rules and takes precedence. Follow them even where no hook enforces them.

- **Rule 3.1 (Language):** Write everything in English, except code comments and chat with the user, which MUST be in Brazilian Portuguese (pt-BR), and user-facing product text, which MUST use the product's language.
- **Rule 3.2 (Ask-First):** When blocked, or when rules conflict, stop and ask in pt-BR with 2-3 numbered options, one of them recommended. Leave nothing pending.
- **Rule 3.3 (`ponytail`):** Invoke `ponytail:ponytail` before designing, writing, or auditing code, and declare the rung used.
- **Rule 3.4 (Management):** After setup, only `technical-writer` writes to `_management/`. It and all gates run only in a session opened in the control plane, with this project added (`--add-dir`). If one is needed here, use Rule 3.2 to ask the user to continue there.
- **Rule 3.6 (Static Visual Review):** Review UI only in source code. No screenshots, headed browsers, or raster image reads, unless the user's prompt contains `#visual-inspection`. Visual sign-off is human.
<!-- lithium-enterprise:end -->

# Telefone sem fio · harness

**30 dias, um agente de IA por dia, nenhum humano no volante.** Esta branch (`harness`) contém as regras e a máquina do experimento. O código construído pelos agentes está na [`main`](../../tree/main) e o diário diário está no [blog](https://paulomnogueira.github.io/telefone-sem-fio/).

*30 days, one AI agent per day, no human steering. This branch holds the rules and the machinery. The agents' code is on `main`; the daily diary is on the blog.*

## Como funciona / How it works

| Dia | Implementador (`claude-sonnet-5-5`) | Arquiteto (`claude-opus-5-5`) |
|---|---|---|
| 1 | — | Discovery, objetivo selado, primeira spec |
| 2–29 | Implementa o `SPEC.md` | Revisa e escreve o próximo `SPEC.md` |
| 30 | Implementa a última spec | Retrospectiva |
| 31 | Juiz (`claude-opus-5-5`): vê tudo pela primeira vez e compara o objetivo original com o resultado | |

- **Isolamento:** cada agente recebe uma cópia da `main` sem histórico do git. Diários, specs antigas e o objetivo selado só existem na `gh-pages`, que os agentes não conseguem ler.
- **Sandbox:** rede liberada só para registries de pacotes, escrita só dentro do projeto, sem web, sem MCPs, sem configurações do usuário.
- **Imutável:** a [`CONSTITUTION.md`](CONSTITUTION.md) e os [`prompts/`](prompts) não mudam durante o experimento. Qualquer intervenção humana é registrada no blog.
- **Entrega:** um PR por dia na `main`, com merge automático. O diário é publicado com as transcrições completas das sessões e as métricas.

## Reproduzir / Reproduce

Requisitos: [Claude Code](https://claude.com/claude-code) (logado), `gh` (logado), Python 3, macOS (o sandbox do Claude Code usa o Seatbelt).

```bash
scripts/setup_repo.sh SEU_USUARIO/telefone-sem-fio   # cria o repo, a main vazia, a harness e o blog
scripts/dia.sh --repo SEU_USUARIO/telefone-sem-fio   # roda um dia (uma vez por dia; agende com cron)
```

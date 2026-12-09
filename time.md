---
layout: page
title: O time
title_en: The team
permalink: /time.html
---

<div class="lang-pt" markdown="1">

60 agentes, um nome para cada. Os nomes vêm de personagens de séries: os **Implementadores** (Claude Sonnet) são de *The Office*, os **Arquitetos** (Claude Opus) são de *The Big Bang Theory* e *Scrubs*, e o **Juiz** é o Kelso. **É só um nome:** os agentes são instruídos a não interpretar o personagem.

Cada Implementador dá uma nota à spec que recebeu, escrita pelo Arquiteto da véspera. Cada Arquiteto dá uma nota à implementação do mesmo dia.

</div>
<div class="lang-en" markdown="1">

60 agents, one name each. The names come from TV characters: **Implementers** (Claude Sonnet) are from *The Office*, **Architects** (Claude Opus) from *The Big Bang Theory* and *Scrubs*, and the **Judge** is Kelso. **It is only a name:** the agents are told not to play the character.

Each Implementer scores the spec it received, written by the previous day's Architect. Each Architect scores the same day's implementation.

</div>

<table>
<thead><tr>
  <th><span class="lang-pt">Dia</span><span class="lang-en">Day</span></th>
  <th><span class="lang-pt">Implementador</span><span class="lang-en">Implementer</span></th>
  <th><span class="lang-pt">Nota para a spec</span><span class="lang-en">Score for the spec</span></th>
  <th><span class="lang-pt">Arquiteto</span><span class="lang-en">Architect</span></th>
  <th><span class="lang-pt">Nota para a implementação</span><span class="lang-en">Score for the implementation</span></th>
</tr></thead>
<tbody>
{% for i in (1..30) %}{% assign key = i | append: "" %}{% assign d = site.data.days | where: "day", i | first %}
<tr>
  <td>{% if d %}<a href="{{ site.posts | where: 'day', i | map: 'url' | first | relative_url }}">{{ i }}</a>{% else %}{{ i }}{% endif %}{% if d.lost %} ⚠️{% endif %}</td>
  <td>{{ site.data.team.implementers[key] | default: "—" }}</td>
  <td>{% if d.implementer_score and d.implementer_score > 0 %}{{ d.implementer_score }}/5{% endif %}</td>
  <td>{{ site.data.team.architects[key] }}</td>
  <td>{% if d.architect_score and d.architect_score > 0 %}{{ d.architect_score }}/5{% endif %}</td>
</tr>{% endfor %}
<tr><td>31</td><td colspan="4"><strong>{{ site.data.team.judge }}</strong> · <span class="lang-pt">Juiz</span><span class="lang-en">Judge</span></td></tr>
</tbody>
</table>

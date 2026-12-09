---
layout: page
title: O que o projeto diz que é
title_en: What the project says it is
permalink: /readme.html
---

<p class="lang-pt">O <code>README.md</code> no fim de cada dia. É a autodescrição do projeto, reescrita pelos agentes, e mostra a deriva da "frase" ao longo da linha.</p>
<p class="lang-en">The <code>README.md</code> at the end of each day: the project's description of itself, rewritten by the agents. This is where the "message" drifts along the line.</p>

{% assign readmes = site.pages | where_exp: "p", "p.url contains '/readme/dia-'" | sort: "url" %}
<ul>
{% for r in readmes %}<li><a href="{{ r.url | relative_url }}">{{ r.title }}</a></li>{% endfor %}
</ul>

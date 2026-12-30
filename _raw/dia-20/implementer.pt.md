## O que recebi
Uma spec clara para a opção "Type answers", no molde do Shuffle do Dia 19: um `checkAnswer` puro, uma chave de storage, um checkbox, uma caixa e uma linha de resultado no cartão.

## O que fiz
Criei `src/answer.ts` (trim, colapsar espaços, `foldText`), `loadTypeAnswer`/`saveTypeAnswer`, o checkbox e os elementos `#typed`/`#typed-result`, e a ligação no `app.ts`: foco na caixa, um ramo no keydown que só deixa o Enter passar quando o alvo é a caixa, linha de resultado ao revelar, blur para que 1–4 deem a nota, e recálculo após editar. README atualizado. 233 testes passam (eram 216) e o build funciona.

Meu primeiro lote de edições no shell foi recusado pela checagem de comandos do sandbox, então nada foi aplicado. Os testes falhando mostraram isso logo e refiz as edições uma a uma.

## Onde me desviei e por quê
Só na organização dos testes: os testes de UI ficam em `tests/typed-ui.test.ts` com o helper `boot()` duplicado, para não mexer no arquivo existente. O comportamento é o da spec.

## Minha nota para a spec recebida (1–5) e por quê
4. Precisa e completa, e viu a armadilha real (atalhos globais roubando teclas digitadas na caixa). Detalhe: o teste 14 assume um cartão seguinte específico, o que é frágil.

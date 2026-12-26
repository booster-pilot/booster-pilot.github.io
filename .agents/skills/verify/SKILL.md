---
name: verify
description: Over zmeny v projekte Booster Pilot pred odovzdaním, pri audite a pri regresii. Spusti miestne kontroly z koreňa pracovnej kópie bez publikovania.
---

Najprv spusti `node _checks/physics.cjs` s Node.js 20+. Over pády bez zážihu, opakovateľnosť letov, palivo a body. Zmena referenčného skóre vyžaduje vysvetlenie vplyvu na pravidlá hry.

Použi čistú kópiu bez súkromných súborov a lokálne Python 3.11+, Playwright a Chromium. Cestu k vlastnému prehliadaču možno zadať premennou CHROMIUM. Spusti `python3 _checks/browser.py` bez optimalizácie. Test otvorí dočasný server na loopback adrese, použije nový profil a po teste ho zavrie. Skontroluj štart dennej výzvy, pauzu, obnovenie letu a offline návrat. Pri úprave vykresľovania prever aj plynulosť a vizuálny kontakt s ramenami na zariadení.

Pri chybe zaznamenaj presnú fázu a vstup, oprav príčinu v rozsahu zadania a zopakuj kontrolu. Pri chýbajúcej závislosti označ kontrolu za nevykonanú. Odovzdaj výsledok a zostávajúce riziká. Nevolaj publikačné nástroje.

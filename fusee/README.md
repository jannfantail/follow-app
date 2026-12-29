# Cap Orbite

Jeu de gestion spatiale pour téléphone, indépendant de l'app Follow : produire des fusées,
du carburant et des satellites (chacun avec sa fonction), les lancer, et évoluer jusqu'à Mars.

- `web/game.js` : règles, prix, durées, technologies et objectifs (tout l'équilibrage est en haut du fichier)
- `web/ui.js` : écrans, dessins, son et cinématiques (liste de plans dans `launchShots`)
- `web/tex.js` : textures calculées au démarrage (grain, nuages, fumée, sol, planètes)
- `app/` : coque Android (WebView, aucune permission, hors ligne)
- `test/sim.js` : 20 parties jouées automatiquement (`node fusee/test/sim.js`)

Compiler l'APK : `cd fusee && gradle assembleDebug`, ou télécharger l'artefact `cap-orbite-apk`
du workflow GitHub « Build Cap Orbite APK ».

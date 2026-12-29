# Cap Orbite

Jeu de gestion spatiale pour téléphone, indépendant de l'app Follow : produire des fusées,
du carburant et des satellites (chacun avec sa fonction), les lancer, et évoluer jusqu'à Mars.

- `web/game.js` : règles, prix, durées, technologies et objectifs (tout l'équilibrage est en haut du fichier)
- `web/ui.js` : écrans, dessins, son et cinématiques (liste de plans dans `launchShots`)
- `web/tex.js` : textures calculées au démarrage (grain, nuages, fumée, sol, planètes)
- `web/version.json` : version publiée, lue par l'app pour se mettre à jour toute seule
- `app/` : coque Android (WebView, Internet seulement pour les mises à jour)
- `test/sim.js` : 20 parties jouées automatiquement (`node fusee/test/sim.js`)

## Publier une mise à jour

```
node fusee/outils/version.js 1.7 "Première nouveauté" "Deuxième nouveauté"
```

puis valider et pousser `fusee/web`. Les apps installées vérifient au lancement (et toutes les 30 minutes au retour dans
le jeu), contrôlent les empreintes, puis appliquent la version au retour suivant. Une version qui ne démarre pas est
abandonnée. L'app lit `main`, puis `claude/eloquent-curie-sl4kis`. Un nouvel APK n'est utile que si `app/` change.

Compiler l'APK : `cd fusee && gradle assembleDebug`, ou télécharger l'artefact `cap-orbite-apk`
du workflow GitHub « Build Cap Orbite APK ».

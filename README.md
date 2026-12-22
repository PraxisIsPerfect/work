# rileyinks.com — Work

Hosted interactive pieces for the Selected Work section. No build step, no dependencies: every file is served as-is.

**Local preview:** `cd work && python3 -m http.server 8080`, then open `http://localhost:8080/piece-1-learning-engineering-function/`. Opening `index.html` directly with `file://` also works.

**Deploy:** push this `work/` directory to the repo root of `github.com/rileyinks/work`, then Settings → Pages → deploy from `main` / root.

**Custom subdomain:** add a `CNAME` file containing `work.rileyinks.com`, and a CNAME DNS record pointing `work` at `rileyinks.<username>.github.io`.

**Squarespace:** the Selected Work page links out to each piece; it does not embed them. Remove the broken empty embed block before publishing.

```
work/
├── README.md
├── CHANGELOG.md                           what changed in each version
├── CNAME                                  (add at deploy time)
├── assets/
│   ├── tokens.css                         shared design system, all pieces
│   └── piece-1.js                         piece 1 behaviour
├── piece-1-learning-engineering-function/
│   └── index.html                         piece 1 markup + piece-scoped CSS
├── authoring-app/                         the authoring app: story page, pictures, live copy
│   ├── index.html                         story page
│   └── app/                               the app with the sample course open
│       ├── index.html                     thin bar around the app
│       ├── editor.html                    the app, one file (built in the authoring-suite repo)
│       └── course-data.js                 the sample course's project file
├── robot-joint/                           sample course, 3D joint based on OpenTorque v2 (CC BY-SA 4.0)
│   ├── index.html                         site navigation around the course
│   ├── course.html                        the course, one file (built in the authoring-suite repo)
│   └── card.jpg                           picture for the Selected Work card
└── versions/                              snapshots, not deployed
    └── v0.1/
```

## Versioning

`versions/vN.N/` holds a full copy of the three build files at each reviewed
milestone. Open one directly in a browser to see that version. Only the files
outside `versions/` are deployed.

A git repo exists at the project root with `v0.1` tagged. If git reports a
locked ref, delete the stale locks once and it will work normally:

```
rm -f .git/HEAD.lock .git/index.lock
```

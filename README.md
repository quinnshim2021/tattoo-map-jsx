# Tattoo Map

Displays obj (initial Cow.obj under public/assets)
Has menu of items in public/assets (png only)
Place sticker. Can replace. Can only place one of each sticker. After placing multiple, you can select the old sticker and move it again.

Controls:
Click -> Drop currently selected sticker
Q -> Move sticker left
E -> Move sticker right
W -> Move sticker up
S -> Move sticker down
Shift + Q -> Rotate left
Shift + E -> Rotate right
Shift + W -> Size up
Shift + S -> Size down
arrow keys -> rotate obj
shift + arrow keys -> zoom obj in/out

Running: ``npm run dev`` and open localhost

How to add new options:
New obj:
- upload new obj, name as subject.obj to be immediately used. Rotate initial positioning based on what we want to view initially

New stickers (tattoos):
- upload png in assets
- add option for png in menu manually

Improvements:
- fix screen sizing/positioning
- fix menu placement after fixing above
- automatically detect stickers
- allow upload stickers

TODO: (8/2/26):
- upload actual obj
- upload actual stickers (and update menu)
- fix positioning bug
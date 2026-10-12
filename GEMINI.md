# Workspace Instructions

## กฎความปลอดภัย Git / GitHub (Git Push Restriction):
- **ห้ามรัน `git push` ขึ้น GitHub หรือ remote repository โดยอัตโนมัติเด็ดขาด** (Never run `git push` automatically).
- อนุญาตให้ทำ `git push` ได้ก็ต่อเมื่อ**ผู้ใช้สั่งด้วยตนเองอย่างชัดเจน**เท่านั้น (e.g. "push to github", "อัปขึ้น github") เพื่อป้องกันความเสี่ยงจากการถูกระงับบัญชี GitHub.
- ทุกการพัฒนาให้จำกัดขอบเขตการทำงานและการทดสอบอยู่บนเครื่องภายใน (Local Environment) เท่านั้น.

# صون — حملة العدالة الاجتماعية

**نصون الأسرة ونحمي المجتمع**

هذا هو المستودع المفتوح لموقع حملة صون ([www.soun4sy.online](https://www.soun4sy.online)). صون حملة مجتمعية تشاركية تعمل بالأدلة والتوثيق على سدّ الفجوة بين مقاصد الشريعة في العدل والرحمة وإجراءات قانون الأحوال الشخصية في سوريا.

المشروع مفتوح للاطلاع والمساهمة، وللاستخدام والتعديل **غير التجاري**: المقالات والمصادر والقوالب والتصاميم والكود، وكل ما يساعد على أن تصل المعرفة الموثوقة إلى الناس.

## كيف تساهم؟

| أريد أن… | الطريق |
|---|---|
| أقترح مادة أو مصدرًا أو تصحيحًا | [افتح نموذج «مساهمة محتوى»](https://github.com/shahlaa2027/soun/issues/new?template=content.yml) |
| أبلّغ عن خطأ في الموقع | [افتح نموذج «خطأ في الموقع»](https://github.com/shahlaa2027/soun/issues/new?template=site-bug.yml) |
| أرفع تعديلًا مباشرة | افتح Pull Request، والخطوات في [CONTRIBUTING.md](CONTRIBUTING.md) |
| أوثّق تجربتي الشخصية مع القضاء الأسري | راسلنا على [campaign@soun4sy.online](mailto:campaign@soun4sy.online) ولا تنشرها هنا |

> **تنبيه خصوصية.** الـ Issues وPull Requests علنية. لا تضع فيها أسماء أطفال أو صورهم، ولا أسماء أطراف، ولا تفاصيل قضايا ما زالت منظورة. التجارب الشخصية تُرسل بالبريد.

صفحة المساهمة على الموقع: [soun4sy.online/contribute.html](https://soun4sy.online/contribute.html)

## تشغيل الموقع محليًا

الموقع مبني بـ [Astro](https://astro.build/) ويعمل على Cloudflare Workers، ويستخدم D1 لحفظ نماذج الموقع.

```bash
npm install
npm run dev        # خادم التطوير
npm run build      # فحص Astro + البناء + فحص الروابط
```

هيكل المجلدات:

- `src/pages/` صفحات الموقع، و`src/content/articles/` المقالات بصيغة Markdown.
- `src/data/` بيانات الموقع (الملاحظات والخط الزمني والتقرير).
- `worker/` واجهات النماذج. لا تضع أسرارًا في الكود، فالأسرار تُحفظ في إعدادات Cloudflare.
- `docs/` صفحة GitHub Pages الخاصة بالمساهمة.
- `src/data/news.json` أخبار الملف المنشورة في [صفحة الأخبار](https://soun4sy.online/news.html)، و`scripts/news/` التجميع الدوري لها (مرتين يوميًا) (التفاصيل في [scripts/news/README.md](scripts/news/README.md)).

## الترخيص

المستودع مفتوح للجميع ليطّلعوا عليه ويساهموا فيه ويستخدموه **لأغراض غير تجارية**، بترخيص [المشاع الإبداعي نسب المصنف – غير تجاري 4.0 (CC BY-NC 4.0)](https://creativecommons.org/licenses/by-nc/4.0/deed.ar). التفاصيل في ملف [LICENSE](LICENSE).

- **يمكنك:** النسخ والتعديل والمشاركة، والتعلّم من الكود، وتنظيم ورشة أو حملة توعوية غير ربحية بالاستناد إلى المواد، مع نسب العمل إلى صون.
- **لا يمكنك دون إذن مكتوب:** استخدام المواد أو الكود في منتج أو خدمة أو حملة تجارية أو بهدف الربح.
- **خارج الترخيص:** الشعار والهوية البصرية، والخطوط، والصور والمواد المملوكة لغير صون.

لطلب إذن لاستخدام تجاري: [campaign@soun4sy.online](mailto:campaign@soun4sy.online)

## تابعنا

[@soun4sy](https://x.com/soun4sy) على X وإنستغرام وبلوسكاي وتيليغرام · [www.soun4sy.online](https://www.soun4sy.online)

---

## English summary

Soun (صون) is a community-driven, evidence-based campaign working to close the gap between the Sharia's goals of justice and mercy and the procedures of Syria's personal status law. This repository holds the campaign website (Astro on Cloudflare Workers) and is open to contributions and to non-commercial reuse under CC BY-NC 4.0 (see LICENSE): articles, sources, corrections, designs and code. Commercial use requires written permission. See [CONTRIBUTING.md](CONTRIBUTING.md). Issues and pull requests are public, so never include children's names or photos, names of parties, or details of ongoing cases. Send personal testimonies by email to campaign@soun4sy.online.

# เส้นทางปั่นจักรยาน: ที่คนปั่นอยู่แล้ว เทียบกับที่ดาวเทียมแนะนำ

ไฟล์ `routes.geojson` (สร้างจาก `scripts/cycling-routes/`) แสดงผลในหน้า `routes.html`

## ข้างในมีอะไร (`properties.kind`)

| kind | คืออะไร | ช่องสำคัญ |
|---|---|---|
| `popular` | เส้นทางที่นักท่องเที่ยวหรือคนเชียงใหม่ปั่นอยู่แล้ว 7 เส้น | `name`, `who`, `sources` (ลิงก์ที่มา) |
| `suggested` | เส้นทางเก็บข้อมูลที่ดาวเทียมแนะนำ 3 ย่าน | `stops` (จุดร้อน/จุดเย็นที่แวะ), `overlap_popular_pct` |
| `hotspot` | จุดร้อน 20 อันดับ (ร้อนกว่าค่ากลางเมือง ≥ 3°C) | `rank`, `road`, `near`, `mean`, `max`, `on_popular` |
| `coolref` | จุดเย็นไว้เทียบ | `road`, `near`, `mean` |

ทุกเส้นมี `km`, `mean` (ร้อนกว่าค่ากลางเมืองเฉลี่ยตลอดทาง °C), `hot_pct` / `cool_pct` (ร้อยละของระยะทางที่อยู่บนช่องร้อนกว่า +2.5°C / เย็นกว่า −2.5°C) และ `hotspots_hit` (อันดับจุดร้อนที่เส้นผ่านในระยะ 60 ม.)

## วิธีทำ
1. **เส้นทางยอดนิยม**: เอาจุดแวะตามลำดับจากทัวร์ปั่น บทความ และเส้นทางที่แชร์บน komoot / bikemap แล้วลากตามถนน OSM (`data/heat3d/roads`) ด้วยเส้นทางสั้นที่สุด ถนนใหญ่ถูกถ่วงให้ยาวขึ้นเล็กน้อยเพื่อให้ใกล้กับที่คนปั่นจริง เป็นเส้นโดยประมาณ ไม่ใช่ GPS จริง
2. **จุดร้อน**: จาก `data/heat3d/grid.json` (ภาพรวม Landsat มี.ค.–พ.ค. 2013–2025) รวมช่องที่ร้อนกว่าค่ากลาง ≥ 3°C ที่ติดกันเป็นกลุ่ม ≥ 20 ช่อง ตัดสนามบิน คะแนน = ความร้อนเฉลี่ย × √จำนวนช่อง + 5 ถ้ามีโรงเรียน/แหล่งท่องเที่ยวใน 250 ม.
3. **เส้นทางแนะนำ**: ในแต่ละย่าน เลือกจุดร้อนคะแนนสูงสุดไม่เกิน 7 จุด เพิ่มจุดเย็น 2 จุด แล้วเรียงเป็นวงที่สั้นที่สุด (nearest neighbour + 2-opt)

สร้างใหม่: `cd scripts/cycling-routes && pip install mapbox-vector-tile networkx scipy && python3 graph.py && python3 export.py`

## ข้อจำกัด
- ดาวเทียมวัดอุณหภูมิพื้นผิวราว 10:50 น. ความละเอียด 60–100 ม. ไม่ใช่อุณหภูมิอากาศ
- ยังไม่ได้ใช้ Strava Global Heatmap หรือข้อมูล GPS จริงของผู้ปั่น
- ทางจักรยานที่ติดป้ายใน OSM ไม่ได้แยกไว้ในไฟล์ถนนของเว็บ (รวมอยู่ในประเภททางเดิน/ทางเล็ก)

## ที่มาของเส้นทางยอดนิยม
- Discova / I Am Chiang Mai: [Historic Old City Bike Tour](https://iamchiangmai.com/chiang-mai-historic-old-city-bike-tour-morning-or-night/) · [Klook](https://www.klook.com/activity/9141-historic-old-city-biking-tour-chiang-mai/) · [Headout night tour](https://www.headout.com/bikes-segway/chiang-mai-night-bike-tour-e-24815)
- Chiang Mai CityLife: [7 beautiful Chiang Mai bicycle trails](https://www.chiangmaicitylife.com/clg/see-do/sports-fitness/cycling/7-beautiful-chiang-mai-bicycle-trails/) · [Annual Sunday Cycling to Doi Suthep](https://chiangmaicitylife.com/citynow/social-life/live-events/annual-sunday-cycling-doi-suthep)
- [ctyeh.com Cycling Guide to Chiang Mai](https://ctyeh.com/articles/248?lang=en)
- [EXO Travel: Cycling Chiang Mai Highlights](https://www.exotravel.com/daytrips/thailand/cycling-chiang-mai-highlights/) · [komoot: NK Bike Rentals – Tha Phae Gate loop](https://www.komoot.com/smarttour/33860516)
- [bikeclimbs: Doi Suthep segment](https://bikeclimbs.com/climb/thailand/chiang-mai-province/suthep/san-phisuea/doi-suthep-d-ysuethph-hnaaswnsatw-hnaapaaywad)
- [GreatRuns: CMU & Ang Kaew](https://greatruns.com/?p=39822) · [komoot: Huay Kaew – Zoo loop](https://www.komoot.com/smarttour/33863975)
- [bikemap: Sanpatong loop via Canal Road](https://www.bikemap.net/en/r/926711) · [komoot: Convention Centre Road loop](https://www.komoot.com/smarttour/33892794)

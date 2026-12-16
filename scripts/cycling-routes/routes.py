# Popular cycling routes in the study area, drawn along OSM roads through the stops each source lists.
from lib import *
S=lambda lat,lon,n=None: snap(lat,lon,n)
# landmarks (lat,lon)
TP=S(18.7878,98.9938,'ถนนชัยภูมิ')            # Tha Phae Gate (outside, moat road)
TPin=S(18.7878,98.9925,'ถนนราชดำเนิน')         # Tha Phae Gate inner end of Ratchadamnoen
CP=S(18.7956,98.9866,'ถนนมณีนพรัตน์')          # Chang Phueak Gate
CMg=S(18.7812,98.9890,'ถนนบำรุงบุรี')          # Chiang Mai Gate
SPg=S(18.7812,98.9816,'ถนนบำรุงบุรี')          # Saen Pung Gate
SDg=S(18.7888,98.9779,'ถนนอารักษ์')            # Suan Dok Gate
HuaLin=S(18.7967,98.9781,'ถนนมณีนพรัตน์'); SiPhum=S(18.7956,98.9937,'ถนนศรีภูมิ')
Katam=S(18.7808,98.9937,'ถนนบำรุงบุรี'); KuHuang=S(18.7806,98.9783,'ถนนบำรุงบุรี')
ChediLuang=S(18.7871,98.9868,'ถนนพระปกเกล้า'); Inthakhin=S(18.7894,98.9866,'ถนนพระปกเกล้า')
ThreeKings=S(18.7905,98.9871,'ถนนพระปกเกล้า'); ChiangMan=S(18.7938,98.9893,'ถนนราชภาคินัย')
LokMoli=S(18.7966,98.9826,'ถนนมณีนพรัตน์'); PhraSingh=S(18.7884,98.9822,'ถนนสิงหราช')
Somphet=S(18.7925,98.9925); Warorot=S(18.7903,99.0005,'ถนนวิชยานนท์')
NightBaz=S(18.7853,99.0013,'ถนนช้างคลาน'); Station=S(18.7848,99.0160,'ถนนเจริญเมือง')
Charoenrat=S(18.7965,99.0035,'ถนนเจริญราษฎร์'); Nawarat=S(18.7878,99.0040)
WiangKaew=S(18.7946,98.9876,'ถนนเวียงแก้ว') if False else S(18.7946,98.9876)
SuanDokTemple=S(18.7880,98.9680,'ถนนสุเทพ'); CMUback=S(18.7905,98.9570,'ถนนสุเทพ')
NimSouth=S(18.7948,98.9675,'ถนนนิมมานเหมินท์'); NimNorth=S(18.8005,98.9675,'ถนนนิมมานเหมินท์')
HKnimman=S(18.8015,98.9678,'ถนนห้วยแก้ว'); CMUfront=S(18.8040,98.9555,'ถนนห้วยแก้ว')
Zoo=S(18.8085,98.9475,'ถนนห้วยแก้ว'); AngKaew=S(18.8060,98.9505); CMUmid=S(18.7985,98.9530)
CanalN=S(18.8100,98.9470,'ถนนเลียบคลองชลประทาน'); CanalS=S(18.7600,98.9560,'ถนนเลียบคลองชลประทาน')
CanalHK=S(18.8040,98.9480,'ถนนเลียบคลองชลประทาน'); CanalSuthep=S(18.7900,98.9520,'ถนนเลียบคลองชลประทาน')
POP={
 'P1':dict(areas=['old'],name='ทัวร์ปั่นชมวัดในเมืองเก่า (เช้า/กลางคืน)',who='นักท่องเที่ยว (ทัวร์มีไกด์)',
   wps=[WiangKaew,TP,TPin,ChediLuang,Inthakhin,ThreeKings,ChiangMan,Somphet,LokMoli,CP,WiangKaew],
   src=[('Discova / I Am Chiang Mai: Historic Old City Bike Tour (12–14 กม. ~4 ชม.)','https://iamchiangmai.com/chiang-mai-historic-old-city-bike-tour-morning-or-night/'),
        ('Klook: Historic Old City Biking Tour','https://www.klook.com/activity/9141-historic-old-city-biking-tour-chiang-mai/'),
        ('Headout: Chiang Mai Night Bike Tour (Grasshopper)','https://www.headout.com/bikes-segway/chiang-mai-night-bike-tour-e-24815')]),
 'P2':dict(areas=['old'],name='ปั่นรอบคูเมือง ผ่าน 5 ประตู',who='นักท่องเที่ยวปั่นเอง / คนเชียงใหม่ออกกำลังกาย',
   wps=[TP,SiPhum,CP,HuaLin,SDg,KuHuang,SPg,CMg,Katam,TP],
   src=[('Chiang Mai CityLife: 7 beautiful Chiang Mai bicycle trails (Old city trail 13 กม.)','https://www.chiangmaicitylife.com/clg/see-do/sports-fitness/cycling/7-beautiful-chiang-mai-bicycle-trails/')]),
 'P3':dict(areas=['old','cmu'],name='เมืองเก่า–นิมมาน วนกลับประตูท่าแพ',who='นักท่องเที่ยวปั่นเอง',
   wps=[TP,TPin,PhraSingh,SDg,SuanDokTemple,NimSouth,NimNorth,HKnimman,HuaLin,CP,ThreeKings,TPin,TP],
   src=[('ctyeh.com: Cycling Guide to Chiang Mai (Old City loop ~25 กม.)','https://ctyeh.com/articles/248?lang=en')]),
 'P4':dict(areas=['ck'],name='ริมปิง กาดหลวง ไนท์บาซาร์ สถานีรถไฟ',who='นักท่องเที่ยว (ทัวร์และเช่าจักรยาน)',
   wps=[TP,Warorot,Charoenrat,Nawarat,NightBaz,Station,Nawarat,TP],
   src=[('EXO Travel: Cycling Chiang Mai Highlights (ริมปิง ท่าแพ ตลาดสมเพชร)','https://www.exotravel.com/daytrips/thailand/cycling-chiang-mai-highlights/'),
        ('komoot: NK Bike Rentals – Tha Phae Gate loop (14.7 กม. สถานีรถไฟ กาดหลวง)','https://www.komoot.com/smarttour/33860516')]),
 'P5':dict(areas=['old','cmu'],name='ประตูท่าแพ → ถนนห้วยแก้ว → สวนสัตว์ (ทางขึ้นดอยสุเทพ)',who='คนเชียงใหม่สายถนน / กิจกรรมปั่นขึ้นดอยประจำปี',
   wps=[TP,TPin,ThreeKings,CP,HuaLin,HKnimman,CMUfront,Zoo],
   src=[('Chiang Mai CityLife: Annual Sunday Cycling to Doi Suthep (เริ่มประตูท่าแพ)','https://chiangmaicitylife.com/citynow/social-life/live-events/annual-sunday-cycling-doi-suthep'),
        ('bikeclimbs: Doi Suthep (หน้าสวนสัตว์–หน้าป้ายวัด) Strava segment','https://bikeclimbs.com/climb/thailand/chiang-mai-province/suthep/san-phisuea/doi-suthep-d-ysuethph-hnaaswnsatw-hnaapaaywad')]),
 'P6':dict(areas=['cmu'],name='ในมหาวิทยาลัยเชียงใหม่ + อ่างแก้ว',who='นักศึกษาและคนในพื้นที่ (ออกกำลังกาย)',
   wps=[CMUfront,AngKaew,CMUmid,CMUback,CMUmid,CMUfront],
   src=[('GreatRuns: Chiang Mai University & Ang Kaew (ทางในมช. 4–5 กม.)','https://greatruns.com/?p=39822'),
        ('komoot: Huay Kaew Arboretum – Chiang Mai Zoo loop from CMU','https://www.komoot.com/smarttour/33863975')]),
 'P7':dict(areas=['cmu'],name='ถนนเลียบคลองชลประทาน (ช่วงในพื้นที่ศึกษา)',who='นักปั่นถนน (ซ้อม/ออกนอกเมือง)',
   wps=[CanalN,CanalHK,CanalSuthep,CanalS],
   src=[('bikemap: Chiang Mai – Sanpatong loop via Canal Road','https://www.bikemap.net/en/r/926711'),
        ('komoot: Convention Centre Road loop from CMU (ทางจักรยานเลียบคลอง)','https://www.komoot.com/smarttour/33892794')]),
}
if __name__=='__main__':
    for k,r in POP.items():
        p=route(r['wps']); a=[anom(n[1],n[0]) for n in p]
        print(k,r['name'],round(plen(p)/1000,2),'km mean',round(np.nanmean(a),2))

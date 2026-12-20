import {categories,score} from "../lib/marketplace.ts";
const profiles=[
 ["computers",5,3,"I compare laptops, processor speeds, RAM, battery life and warranties."],
 ["phones",5,5,"I help compare smartphones, mobile cameras, storage and mobile accessories."],
 ["appliances",5,4,"I advise on energy labels, appliances, refrigerators and washing machines."],
 ["decor",2,4,"Balloon arches, themed birthday decorations and party supplies."],
 ["cakes",2,5,"Custom bakery orders, birthday cakes, flavours and delivery coordination."],
 ["gifts",2,3,"Party return gifts, gift wrapping, toys and stationery for children."],
 ["fabrics",0,4,"I source silk, traditional textiles and bridal outfits from local markets."],
 ["jewellery",0,3,"I compare wedding jewellery, earrings, necklaces and matching accessories."],
 ["invitations",0,5,"Printing wedding invitations, envelopes, stationery and custom cards."]
].map(([id,c,experience,bio])=>({id,experience,bio,categories:[categories[c]],areas:["Central Delhi"],tiers:["expert"],languages:["Hindi","English"],gender:"Prefer not to say",status:"Approved",available:1}));
const requests=[
 ["computers","Compare laptops for programming and long battery life.","प्रोग्रामिंग के लिए लंबी बैटरी वाला लैपटॉप चुनना है।"],
 ["phones","Help me pick a phone with a camera for night photos.","रात में अच्छी फोटो लेने वाला फोन चाहिए।"],
 ["appliances","Which fridge uses the least electricity?","कम बिजली खर्च करने वाला फ्रिज खरीदना है।"],
 ["decor","Find balloons for a space themed birthday party.","जन्मदिन की सजावट के लिए गुब्बारे चाहिए।"],
 ["cakes","Order a chocolate birthday cake for twenty guests.","बीस लोगों के लिए चॉकलेट का केक ऑर्डर करना है।"],
 ["gifts","Pick small presents for the kids to take home after the party.","पार्टी के बाद बच्चों को देने के लिए छोटे तोहफे चाहिए।"],
 ["fabrics","Find a silk saree for the wedding.","शादी के लिए रेशमी साड़ी खरीदनी है।"],
 ["jewellery","I need earrings to match my wedding necklace.","शादी के हार से मेल खाते झुमके चाहिए।"],
 ["invitations","Compare printers for wedding cards and envelopes.","शादी के निमंत्रण कार्ड और लिफाफे छपवाने हैं।"]
];
export const cases=requests.flatMap(([target,en,hi])=>Object.entries({en,hi}).map(([lang,task])=>{
 const category=profiles.find(p=>p.id===target).categories[0];
 const query={area:"Central Delhi",tier:"expert",category,language:"Any language",gender_preference:"No preference"};
 const candidates=profiles.map(p=>({...p,score:score(p,query)})).filter(p=>p.score>0).sort((a,b)=>b.score-a.score);
 return {target,lang,task,candidates};
}));
export function metrics(order,target){
 const pos=order.indexOf(target)+1;
 if(!pos)throw Error("Missing target");
 return {top1:Number(pos===1),recall3:Number(pos<=3),precision3:Number(pos<=3)/3,ndcg3:pos<=3?1/Math.log2(pos+1):0,mrr:1/pos};
}
export function summarize(rows){
 return ["all","en","hi"].flatMap(language=>["rules","hybrid"].map(method=>{
 const sample=rows.filter(r=>language==="all"||r.lang===language).map(r=>metrics(r[method],r.target));
 const summary={language,method,n:sample.length};
 for(const k of Object.keys(sample[0]))summary[k]=Number((sample.reduce((s,r)=>s+r[k],0)/sample.length).toFixed(4));
 return summary;
 }));
}

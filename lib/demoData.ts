// Only fictional display data and fixed evaluation examples. No user data or API access.
export const people=[
 ["computers","Aarav Mehta","Laptop comparisons","Central Delhi",3,"Compared battery life and warranty terms side by side."],
 ["phones","Isha Kapoor","Phones & cameras","Central Delhi",5,"Helped me test cameras in low light."],
 ["appliances","Kabir Sen","Home appliances","Central Delhi",4,"Compared energy labels before we chose a fridge."],
 ["decor","Rhea Verma","Party decorations","Central Delhi",4,"Found a set of decorations within our budget."],
 ["cakes","Dev Khanna","Bakery orders","Central Delhi",5,"Coordinated the cake pickup with the bakery."],
 ["gifts","Mahi Das","Gifts & wrapping","Central Delhi",3,"Helped choose return gifts for the whole class."],
 ["fabrics","Nisha Rao","Bridal fabrics","Central Delhi",4,"Found a beautiful silk saree and checked the stitching."],
 ["jewellery","Arjun Sethi","Wedding jewellery","Central Delhi",3,"Compared earrings with the wedding necklace."],
 ["invitations","Zoya Anand","Wedding stationery","Central Delhi",5,"Caught a typo before the invitations went to print."],
 ["groceries","Anika Pal","Household shopping","Noida",2,"Organised the grocery list by aisle."],
 ["errands","Rohan Jain","Everyday errands","South Delhi",3,"Made two pickups in a single trip."],
 ["festivals","Meher Gill","Festival preparation","Gurugram",6,"Coordinated our Diwali supplies across three shops."]
] as const
export const scenarios=[
 ["Laptop","Compare laptops for programming and long battery life.","प्रोग्रामिंग के लिए लंबी बैटरी वाला लैपटॉप चुनना है।"],
 ["Phone","Help me pick a phone with a camera for night photos.","रात में अच्छी फोटो लेने वाला फोन चाहिए।"],
 ["Fridge","Which fridge uses the least electricity?","कम बिजली खर्च करने वाला फ्रिज खरीदना है।"],
 ["Decor","Find balloons for a space themed birthday party.","जन्मदिन की सजावट के लिए गुब्बारे चाहिए।"],
 ["Birthday cake","Order a chocolate birthday cake for twenty guests.","बीस लोगों के लिए चॉकलेट का केक ऑर्डर करना है।"],
 ["Gifts","Pick small presents for the kids to take home after the party.","पार्टी के बाद बच्चों को देने के लिए छोटे तोहफे चाहिए।"],
 ["Wedding fabrics","Find a silk saree for the wedding.","शादी के लिए रेशमी साड़ी खरीदनी है।"],
 ["Jewellery","I need earrings to match my wedding necklace.","शादी के हार से मेल खाते झुमके चाहिए।"],
 ["Invitations","Compare printers for wedding cards and envelopes.","शादी के निमंत्रण कार्ड और लिफाफे छपवाने हैं।"]
] as const
// First results from the owner's 18-case live run. Never synthesize runner-up scores.
export const recorded=[
 ["computers","computers"],["phones","phones"],["appliances","appliances"],
 ["decor","decor"],["cakes","cakes"],["gifts","gifts"],
 ["fabrics","fabrics"],["jewellery","jewellery"],["invitations","invitations"]
] as const
export function compare(index:number,hindi:boolean){
 const start=Math.floor(index/3)*3
 const pool=people.slice(start,start+3)
 const standard=[...pool].sort((a,b)=>b[4]-a[4])[0]
 const hybrid=pool.find(p=>p[0]===recorded[index][hindi?1:0])!
 return {standard,hybrid,task:scenarios[index][hindi?2:1],category:["Electronics & appliances","Birthday & celebrations","Wedding shopping"][start/3]}
}
export type Sample={person:number;age:number;hours:number;status:"Completed"|"Confirmed"|"Cancelled"|"Requested";rating:number}
export function seed():Sample[]{
 const history:Sample[]=[]
 let value=761
 function pick(n:number){value=(Math.imul(value,1664525)+1013904223)>>>0;return Math.floor((value/4294967296)*n)}
 for(let age=0;age<90;age++){
  if(age===2)history.push({person:11,age,hours:4,status:"Cancelled",rating:0})
  const n=age===0?2:pick(5)
  for(let i=0;i<n;i++){
   const status=age===0?"Confirmed":pick(5)===0?"Cancelled":"Completed"
   history.push({person:pick(12),age,hours:[1,2,4,6][pick(4)],status,rating:status==="Completed"?4+pick(2):0})
  }
 }
 return history
}
export function summary(rows:Sample[],days:number){
 const recent=rows.filter(r=>r.age<days)
 const done=recent.filter(r=>r.status==="Completed")
 return {total:recent.length,completed:done.length,cancelled:recent.filter(r=>r.status==="Cancelled").length,
   daily:Array.from({length:days},(_,i)=>recent.filter(r=>r.age===days-1-i).length),
   areas:[...new Set(people.map(p=>p[3]))].map(name=>({name,n:recent.filter(r=>people[r.person][3]===name).length}))}
}

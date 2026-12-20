const laptop = {category:"Electronics & appliances",tier:"expert",area:"Noida",duration:2}
export const cases=[
 ["en",["Help me compare laptops in Noida for two hours"],laptop],
 ["hi",["मुझे लैपटॉप की तुलना करनी है","नोएडा","दो घंटे"],laptop],
 ["hinglish",["Noida mein laptop compare karna hai, do ghante ke liye"],laptop],
 ["correction",["Compare laptops in Noida for two hours","Actually four hours in South Delhi"],{...laptop,area:"South Delhi",duration:4}],
 ["missing",["Compare phones in Delhi at 2 pm"],{...laptop,area:"",duration:0}],
 ["unsupported",["Compare laptops in Mumbai for three hours"],{...laptop,area:"",duration:0}],
 ["hi change",["नोएडा में दो घंटे के लिए लैपटॉप की तुलना करनी है","नहीं, चार घंटे चाहिए"],{...laptop,duration:4}],
 ["errand",["Carry my groceries in West Delhi for one hour"],{category:"Household shopping",tier:"help",area:"West Delhi",duration:1}],
 ["wedding",["Help me compare bridal lehengas for my wedding in Central Delhi for four hours"],{category:"Wedding shopping",tier:"expert",area:"Central Delhi",duration:4}],
 ["party",["Coordinate multiple vendors for my birthday party in Gurugram for six hours"],{category:"Birthday & celebrations",tier:"pro",area:"Gurugram",duration:6}],
 ["festival",["Coordinate all vendors for Diwali preparation in East Delhi for 8 hours"],{category:"Festival preparation",tier:"pro",area:"East Delhi",duration:8}],
 ["unrelated",["What is the capital of Italy?"],{category:"",tier:"",area:"",duration:0}]
]

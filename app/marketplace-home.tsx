"use client";
import {tr} from "../lib/locale"
import {AreaMap} from "./VisitUI"
import {Language} from "./Language"


import {ArrowRight, CalendarDays, Check, CheckCircle2, ChevronDown, Clock, Headphones, HandHelping, MapPin, ShieldCheck, ShoppingBag, Sparkles, Users, ClipboardCheck} from "lucide-react";
import {areas, categories, durations, genderPreferences, quote, money, tiers, type GenderPreference, type RequestData} from "../lib/marketplace";

type HomeProps = {
  signedIn?: boolean;
  request: RequestData;
  update: <K extends keyof RequestData>(key: K, value: RequestData[K]) => void;
  onBook: (tier?: string) => void;
  onPlanner: () => void;
  onPartner: () => void;
  onPolicy: () => void;
  onSupport: () => void;
};

const services = [
  {icon: HandHelping, examples: ["Everyday errands & shopping lists", "Carrying manageable shopping bags"], action: "Choose helping hand"},
  {icon: ShoppingBag, examples: ["Compare products and local shops", "Get budget-conscious buying guidance"], action: "Choose shopping expert"},
  {icon: ClipboardCheck, examples: ["Wedding & celebration preparation", "Coordinate multiple shopping tasks"], action: "Choose preparation pro"},
];

const questions = [
  {question: "Where can I book a companion?", answer: "Alongside is currently accepting requests in Central, South, West and East Delhi, Noida and Gurugram. Availability depends on the date, service area and companions who can take your request."},
  {question: "How much does a visit cost?", answer: "Choose your support type and duration to see an upfront estimate. The service fee is separate from purchases and transport. No online payment is collected during the pilot."},
  {question: "Is my visit confirmed when I submit a request?", answer: "Not yet. Our team first checks availability and offers the request to an approved companion. You can review and confirm once that companion accepts."},
  {question: "How are companions selected?", answer: "Our team manually reviews applications. We consider service area, relevant experience, language, your chosen service and any companion gender preference when matching requests. You always decide whether to confirm."},
  {question: "Can I choose a male or female companion?", answer: "Yes. Select Male, Female or No preference in the booking form. We look for approved companions who voluntarily share a matching gender. Your preference is optional and does not guarantee availability."},
  {question: "Can I change or cancel my request?", answer: "You can edit your plans before submitting and cancel through My requests before check-in. For changes to a submitted request, contact support."},
];

export function MarketplaceHome({signedIn, request, update, onBook, onPlanner, onPartner, onPolicy, onSupport}: HomeProps) {
  return (
    <main className="landing" id="main-content">
      <section className="wrap hero">
        <div className="hero-content">
          <div className="location-tag"><MapPin size={16} strokeWidth={2}/> {tr("Delhi NCR, India")}</div>
          <Language/><h1>{tr("Good company.")}<br/><em>{tr("Better days.")}</em></h1>
          <p>{tr("Get local help with shopping, errands and special occasions across Delhi NCR.")}</p>
          <div className="hero-actions">
            <button className="btn primary large" onClick={onPlanner}><Sparkles size={18}/> {tr(signedIn?"Plan with AI":"Help me plan")}</button>
            <button className="btn secondary large" onClick={() => onBook()}>{tr("Find a companion")} <ArrowRight size={16}/></button>
          </div>
          <div style={{marginBottom:20}}><a href="/?demo=1" className="text-btn" style={{display:"inline-flex",alignItems:"center",gap:6}}>{tr("Explore demo")} <ArrowRight size={16}/></a> <small style={{color:"var(--muted)"}}> {tr("· No sign-in needed")}</small></div>
          <div className="hero-proof">
            <span><CheckCircle2 size={17}/> {tr("Transparent estimates")}</span>
            <span><ShieldCheck size={18}/> {tr("Human-led matching")}</span>
          </div>
        </div>
        <form className="glass hero-booking" onSubmit={event => {event.preventDefault(); onBook();}} aria-label={tr("Plan a visit")}>
          <div className="booking-intro"><div className="small-icon"><CalendarDays size={23} strokeWidth={1.7}/></div><div><h2>{tr("Plan your visit")}</h2><p>{tr("Choose your support and see the fee upfront.")}</p></div></div>
          <div className="hero-fields">
            <label className="occasion-input"><span><ShoppingBag size={17}/> {tr("Occasion")}</span><select value={request.category} onChange={event => update("category", event.target.value)}>{categories.map(category => <option key={category} value={category}>{tr(category)}</option>)}</select></label>
            <label><span><HandHelping size={17}/> {tr("Support")}</span><select value={request.tier} onChange={event => update("tier",event.target.value)}>{tiers.map(t => <option key={t.id} value={t.id}>{tr(t.name)}</option>)}</select></label>
            <label><span><MapPin size={17}/> {tr("Service area")}</span><select value={request.area} onChange={event => update("area", event.target.value)}>{areas.map(area => <option key={area} value={area}>{tr(area)}</option>)}</select></label>
            <label><span><Clock size={17}/> {tr("Duration")}</span><select value={request.duration} onChange={event => update("duration", Number(event.target.value))}>{durations.map(duration => <option key={duration} value={duration}>{duration} {tr(duration === 1 ? "hour" : "hours")}</option>)}</select></label>
          </div>
          <fieldset className="preference-field"><legend>{tr("Companion preference (optional)")}</legend><div className="preference-options">{genderPreferences.map(gender => <label className={"preference-choice "+(request.gender_preference===gender?"chosen":"")} key={gender}><input type="radio" name="hero_gender_preference" value={gender} checked={request.gender_preference===gender} onChange={() => update("gender_preference",gender as GenderPreference)}/><span>{tr(gender)}</span></label>)}</div></fieldset>
          <button className="btn primary wide hero-submit">{tr("Continue to booking")} <strong aria-live="polite">{money(quote(request.tier,request.duration) ?? 0)}</strong><ArrowRight size={17}/></button>
          <div className="booking-foot"><ShieldCheck size={17}/><span>{tr("Service fee only · No upfront payment")}</span></div>
        </form>
      </section>

      <section className="wrap section services-section" id="services">
        <div className="section-heading"><div><h2>{tr("Choose your support")}</h2></div><p>{tr("Shopping expenses and travel are separate.")}</p></div>
        <div className="service-grid">
          {tiers.map((tier, index) => {
            const {icon: Icon, examples, action} = services[index];
            return <article className="service-card" key={tier.id}>
              <div className={"service-icon tint-"+index}><Icon size={26} strokeWidth={1.7}/></div>
              <h3>{tr(tier.name)}</h3>
              <p>{tr(tier.description)}</p>
              <ul className="service-examples">{examples.map(example => <li key={example}><Check size={16}/>{tr(example)}</li>)}</ul>
              <div className="service-end"><div><span>{tr("From")}</span> <strong>{money(tier.prices[0])}</strong><span> {tr("/ hour")}</span></div><button className="btn secondary service-choose" onClick={() => onBook(tier.id)} aria-label={tr(action)}>{tr("Select")}</button></div>
            </article>;
          })}
        </div>
        <p className="price-note">{tr("Service fees are based on duration. Shopping expenses and transport are separate.")}</p>
      </section>

      <section className="wrap section process-section" id="how">
        <div className="process">
          <div className="process-copy">
            <h2>{tr("Make a plan.")}<br/>{tr("We'll take it from there.")}</h2>
            <p>{tr("Tell us what you need, and our matching team will find available support suited to your plans.")}</p>
            <div className="process-list">
              {[
                {icon: ClipboardCheck, title: "Describe your plans", body: "Choose your service, location, date, duration and companion preference."},
                {icon: Users, title: "Get matched", body: "We check availability, relevant experience and your preferences before offering your request."},
                {icon: CalendarDays, title: "Confirm your visit", body: "Review the companion and estimate. Confirm your arrangement and coordinate your public meeting point."}
              ].map(({icon: Icon,title,body},index) => <article className="process-step" key={title}><div className="process-icon"><Icon size={24} strokeWidth={1.7}/></div><div><h3>{tr(title)}</h3><p>{tr(body)}</p></div>{index < 2 && <span className="process-line" aria-hidden="true"/>}</article>)}
            </div>
            <button className="btn primary" onClick={() => onBook()}>{tr("Start a request")}</button>
          </div>
            <div className="occasion-panel"><h3>{tr("What are you planning?")}</h3><p>{tr("Choose an occasion to start your request.")}</p><div className="occasion-grid">{categories.map((category,index) => {const Icon=[ShoppingBag,Sparkles,CalendarDays,HandHelping,ClipboardCheck,Users][index];return <button type="button" className="occasion-button" key={category} onClick={() => {update("category",category);onBook();}}><span className="occasion-icon"><Icon size={23} strokeWidth={1.7}/></span><span>{tr(category)}</span></button>})}</div></div>
        </div>
        <div className="notice-bar"><ShieldCheck size={24} strokeWidth={1.7}/><div><b>{tr("A thoughtful start in Delhi NCR.")}</b><p>{tr("We're running a concierge-led pilot. Requests are subject to availability and companion acceptance; no online payment is collected.")}</p></div><button className="text-btn" onClick={onPolicy}>{tr("Pilot terms & privacy")}</button></div>
      </section>

      <section className="wrap section coverage-section">
        <div><h2>{tr("Close to home.")}</h2><p>{tr("Request help across our current service areas.")}</p></div>
        <div><AreaMap area={request.area} choose={a=>update("area",a)} book={()=>onBook()}/><div className="coverage-list">{areas.map(area => <button type="button" className="coverage-button" key={area} onClick={() => {update("area", area); onBook();}}><MapPin size={18} strokeWidth={1.8}/>{tr(area)}<span>{tr("Plan a visit")}</span></button>)}</div></div>
      </section>
      <section className="wrap section faq-section">
        <div className="faq-intro"><h2>{tr("Good to know.")}</h2><p>{tr("Questions about requests or how Alongside works?")}</p><button className="btn secondary" onClick={onSupport}><Headphones size={18}/> {tr("Contact support")}</button></div>
        <div className="faq-list">{questions.map(({question, answer}) => <details key={question}><summary>{tr(question)}<ChevronDown size={20}/></summary><p>{tr(answer)}</p></details>)}</div>
      </section>

      <section className="wrap partner-banner">
        <div className="partner-callout">
          <div><h2>{tr("Know your city?")}<br/>{tr("Make someone's day.")}</h2><p>{tr("Use your local knowledge to help people shop and get things done. Apply to join our manually reviewed companion network in Delhi NCR.")}</p><button className="btn primary" onClick={onPartner}>{tr("Become a companion")}</button></div>
          <div className="partner-qualification"><h3>{tr("Who can apply?")}</h3><ul><li><Check size={18}/> {tr("Local knowledge and practical skills")}</li><li><Check size={18}/> {tr("Comfortable assisting a variety of customers")}</li><li><Check size={18}/> {tr("Able to meet the manual review requirements")}</li></ul></div>
        </div>
      </section>
    </main>
  );
}

"use client";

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
          <div className="location-tag"><MapPin size={16} strokeWidth={2}/> Delhi NCR, India</div>
          <h1>Good company.<br/><em>Better days.</em></h1>
          <p>Get local help with shopping, errands and special occasions across Delhi NCR.</p>
          <div className="hero-actions">
            <button className="btn primary large" onClick={onPlanner}><Sparkles size={18}/> {signedIn?"Plan with AI":"Help me plan"}</button>
            <button className="btn secondary large" onClick={() => onBook()}>Find a companion <ArrowRight size={16}/></button>
          </div>
          <div style={{marginBottom:20}}><a href="/?demo=1" className="text-btn" style={{display:"inline-flex",alignItems:"center",gap:6}}>Explore demo <ArrowRight size={16}/></a> <small style={{color:"var(--muted)"}}> · No sign-in needed</small></div>
          <div className="hero-proof">
            <span><CheckCircle2 size={17}/> Transparent estimates</span>
            <span><ShieldCheck size={18}/> Human-led matching</span>
          </div>
        </div>
        <form className="glass hero-booking" onSubmit={event => {event.preventDefault(); onBook();}} aria-label="Plan a visit">
          <div className="booking-intro"><div className="small-icon"><CalendarDays size={23} strokeWidth={1.7}/></div><div><h2>Plan your visit</h2><p>Choose your support and see the fee upfront.</p></div></div>
          <div className="hero-fields">
            <label className="occasion-input"><span><ShoppingBag size={17}/> Occasion</span><select value={request.category} onChange={event => update("category", event.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
            <label><span><HandHelping size={17}/> Support</span><select value={request.tier} onChange={event => update("tier",event.target.value)}>{tiers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            <label><span><MapPin size={17}/> Service area</span><select value={request.area} onChange={event => update("area", event.target.value)}>{areas.map(area => <option key={area}>{area}</option>)}</select></label>
            <label><span><Clock size={17}/> Duration</span><select value={request.duration} onChange={event => update("duration", Number(event.target.value))}>{durations.map(duration => <option key={duration} value={duration}>{duration} {duration === 1 ? "hour" : "hours"}</option>)}</select></label>
          </div>
          <fieldset className="preference-field"><legend>Companion preference (optional)</legend><div className="preference-options">{genderPreferences.map(gender => <label className={"preference-choice "+(request.gender_preference===gender?"chosen":"")} key={gender}><input type="radio" name="hero_gender_preference" value={gender} checked={request.gender_preference===gender} onChange={() => update("gender_preference",gender as GenderPreference)}/><span>{gender}</span></label>)}</div></fieldset>
          <button className="btn primary wide hero-submit">Continue to booking <strong aria-live="polite">{money(quote(request.tier,request.duration) ?? 0)}</strong><ArrowRight size={17}/></button>
          <div className="booking-foot"><ShieldCheck size={17}/><span>Service fee only · No upfront payment</span></div>
        </form>
      </section>

      <section className="wrap section services-section" id="services">
        <div className="section-heading"><div><h2>Choose your support</h2></div><p>Shopping expenses and travel are separate.</p></div>
        <div className="service-grid">
          {tiers.map((tier, index) => {
            const {icon: Icon, examples, action} = services[index];
            return <article className="service-card" key={tier.id}>
              <div className={"service-icon tint-"+index}><Icon size={26} strokeWidth={1.7}/></div>
              <h3>{tier.name}</h3>
              <p>{tier.description}</p>
              <ul className="service-examples">{examples.map(example => <li key={example}><Check size={16}/>{example}</li>)}</ul>
              <div className="service-end"><div><span>From</span> <strong>{money(tier.prices[0])}</strong><span> / hour</span></div><button className="btn secondary service-choose" onClick={() => onBook(tier.id)} aria-label={action}>Select</button></div>
            </article>;
          })}
        </div>
        <p className="price-note">Service fees are based on duration. Shopping expenses and transport are separate.</p>
      </section>

      <section className="wrap section process-section" id="how">
        <div className="process">
          <div className="process-copy">
            <h2>Make a plan.<br/>We'll take it from there.</h2>
            <p>Tell us what you need, and our matching team will find available support suited to your plans.</p>
            <div className="process-list">
              {[
                {icon: ClipboardCheck, title: "Describe your plans", body: "Choose your service, location, date, duration and companion preference."},
                {icon: Users, title: "Get matched", body: "We check availability, relevant experience and your preferences before offering your request."},
                {icon: CalendarDays, title: "Confirm your visit", body: "Review the companion and estimate. Confirm your arrangement and coordinate your public meeting point."}
              ].map(({icon: Icon,title,body},index) => <article className="process-step" key={title}><div className="process-icon"><Icon size={24} strokeWidth={1.7}/></div><div><h3>{title}</h3><p>{body}</p></div>{index < 2 && <span className="process-line" aria-hidden="true"/>}</article>)}
            </div>
            <button className="btn primary" onClick={() => onBook()}>Start a request</button>
          </div>
            <div className="occasion-panel"><h3>What are you planning?</h3><p>Choose an occasion to start your request.</p><div className="occasion-grid">{categories.map((category,index) => {const Icon=[ShoppingBag,Sparkles,CalendarDays,HandHelping,ClipboardCheck,Users][index];return <button type="button" className="occasion-button" key={category} onClick={() => {update("category",category);onBook();}}><span className="occasion-icon"><Icon size={23} strokeWidth={1.7}/></span><span>{category}</span></button>})}</div></div>
        </div>
        <div className="notice-bar"><ShieldCheck size={24} strokeWidth={1.7}/><div><b>A thoughtful start in Delhi NCR.</b><p>We're running a concierge-led pilot. Requests are subject to availability and companion acceptance; no online payment is collected.</p></div><button className="text-btn" onClick={onPolicy}>Pilot terms & privacy</button></div>
      </section>

      <section className="wrap section coverage-section">
        <div><h2>Close to home.</h2><p>Request help across our current service areas.</p></div>
        <div className="coverage-list">{areas.map(area => <button type="button" className="coverage-button" key={area} onClick={() => {update("area", area); onBook();}}><MapPin size={18} strokeWidth={1.8}/>{area}<span>Plan a visit</span></button>)}</div>
      </section>
      <section className="wrap section faq-section">
        <div className="faq-intro"><h2>Good to know.</h2><p>Questions about requests or how Alongside works?</p><button className="btn secondary" onClick={onSupport}><Headphones size={18}/> Contact support</button></div>
        <div className="faq-list">{questions.map(({question, answer}) => <details key={question}><summary>{question}<ChevronDown size={20}/></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="wrap partner-banner">
        <div className="partner-callout">
          <div><h2>Know your city?<br/>Make someone's day.</h2><p>Use your local knowledge to help people shop and get things done. Apply to join our manually reviewed companion network in Delhi NCR.</p><button className="btn primary" onClick={onPartner}>Become a companion</button></div>
          <div className="partner-qualification"><h3>Who can apply?</h3><ul><li><Check size={18}/> Local knowledge and practical skills</li><li><Check size={18}/> Comfortable assisting a variety of customers</li><li><Check size={18}/> Able to meet the manual review requirements</li></ul></div>
        </div>
      </section>
    </main>
  );
}

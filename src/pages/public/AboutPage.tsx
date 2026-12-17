import { Link } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/common/Button";
import { Reveal } from "@/components/common/Feedback";

const PILLARS = [
  {
    num: "01",
    title: "Rooms directly from owners",
    body: "Students and young professionals often lose a full month's rent to middlemen. HomeBite connects you directly with verified property owners—zero brokerage, clear deposits, and real room photos.",
  },
  {
    num: "02",
    title: "Home-cooked meals like dabba",
    body: "Inspired by Mumbai's trusted dabba network, local home cooks publish daily menus and monthly meal plans. Even cooks who prefer speaking over typing can record a voice note in Hindi, Marathi, or English.",
  },
  {
    num: "03",
    title: "One honest monthly cost",
    body: "Rent is only half the story. Every room card and our shared monthly calculator combine PG rent + (meal price × meals per day × days) so you know your real monthly budget before you move.",
  },
];

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="relative flex min-h-[300px] sm:min-h-[360px] items-end overflow-hidden bg-[#131C2E] px-4 py-14 sm:py-20 text-white sm:px-6 lg:px-8">
        <img
          src="/images/rooms-campus.jpg"
          alt=""
          loading="lazy"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#141D2E]/78 via-[#131C2E]/45 to-transparent"
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">About HomeBite</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Rooms without brokers. Meals from home.</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFFDF8]/80 sm:text-base">
            Built for students and working professionals moving to a new city.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {PILLARS.map((item, idx) => (
            <Reveal key={item.num} delay={idx * 70}>
              <article className="h-full rounded-2xl border border-[#EAE3D5] bg-white p-6 shadow-[var(--shadow-soft)]">
                <span className="text-xs font-bold text-[#1B263B]">{item.num}</span>
                <h2 className="mt-2 text-lg font-bold text-[#1B263B]">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#647084]">{item.body}</p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={100}>
          <section className="mt-10 grid items-center gap-8 rounded-3xl border border-[#EAE3D5] bg-white p-6 shadow-[var(--shadow-soft)] lg:grid-cols-[1.1fr_0.9fr] lg:p-10">
            <div>
              <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
                Transparency &amp; Safety
              </span>
              <h2 className="mt-3 text-2xl font-bold text-[#1B263B] sm:text-3xl">
                5+ room photos and full home documents on every listing
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#647084]">
                Before a PG or flat goes live on HomeBite, owners must upload at least five real photos covering the home and rooms,
                along with full property documents and reference details (owner ID proof, ownership deed or rental authorisation, and utility proof) for admin review.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#647084]">
                Phone numbers and email addresses stay private on the server until a property owner explicitly accepts your enquiry.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/rooms">
                  <Button>Browse PG rooms</Button>
                </Link>
                <Link to="/cooks">
                  <Button variant="accent">Explore home cooks</Button>
                </Link>
                <Link to="/faq">
                  <Button variant="secondary">Read FAQ</Button>
                </Link>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl">
              <img src="/images/rooms-standard.jpg" alt="Clean furnished student PG room" loading="lazy" className="aspect-[16/10] w-full object-cover" />
            </div>
          </section>
        </Reveal>
      </div>
    </PublicLayout>
  );
}

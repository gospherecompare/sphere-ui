import React from "react";

import {
  FaBriefcase,
  FaCheckCircle,
  FaEnvelope,
  FaHeadset,
  FaNewspaper,
  FaRoute,
} from "react-icons/fa";

import SEO from "../SEO";
import CompanyPageShell from "../ui/CompanyPageShell";
import { createContactPageSchema } from "../../utils/schemaGenerators";
import { mobileXContactChannels } from "../../utils/mobileXContactChannels";

const SITE_ORIGIN = "https://mobilesx.in";
const CONTACT_EMAIL = "contact@mobilesx.in";

const iconByKey = {
  business: FaBriefcase,
  contact: FaRoute,
  news: FaNewspaper,
  support: FaHeadset,
};

const highlights = [
  {
    icon: FaCheckCircle,
    title: "Choose the right inbox",
    text: "Direct routing helps product corrections, press notes and partnerships reach the correct team.",
  },
  {
    icon: FaEnvelope,
    title: "Include useful context",
    text: "Share the affected page URL, product name and a clear description of the request.",
  },
  {
    icon: FaRoute,
    title: "One request per topic",
    text: "Keeping separate topics in separate messages makes review and follow-up easier.",
  },
];

const Contact = () => {
  const canonical = `${SITE_ORIGIN}/contact/`;

  const schema = createContactPageSchema({
    name: "Contact MobilesX",
    description:
      "Contact MobilesX for brand partnerships, advertising, sponsorships, affiliate opportunities, press material, product data corrections and support.",
    url: canonical,
    email: CONTACT_EMAIL,
  });

  return (
    <>
      <SEO
        title="Contact MobilesX | Support, Corrections and Partnerships"
        description="Contact MobilesX about brand partnerships, advertising, sponsorships, affiliate opportunities, product launches, data corrections and website support."
        url={canonical}
        schema={schema}
      />

      <CompanyPageShell
        eyebrow="Contact MobilesX"
        title="Send your message to the right team."
        intro="Choose the right team for brand or retail partnerships, press and launch information, product corrections, or help using MobilesX."
        icon={FaEnvelope}
        highlights={highlights}
        sections={[]}
        pageClassName="hooks-company-page--white"
        contactLabel="Email general enquiries"
        contactTo={`mailto:${CONTACT_EMAIL}`}
      >
        <section
          className="hooks-contact-grid"
          aria-label="MobilesX contact channels"
        >
          {mobileXContactChannels.map((channel) => {
            const Icon = iconByKey[channel.key] || FaEnvelope;

            return (
              <article key={channel.key} className="hooks-contact-card">
                <div className="hooks-contact-card__icon">
                  <Icon aria-hidden="true" />
                </div>

                <p className="hooks-eyebrow">{channel.name}</p>

                <h2>{channel.headline}</h2>

                <p>{channel.summary}</p>

                <div className="hooks-contact-card__help">
                  <strong>Helpful details to include</strong>

                  <ul>
                    {channel.key === "support" ? (
                      <>
                        <li>Page URL and product name</li>
                        <li>Incorrect value or broken behaviour</li>
                        <li>Source or screenshot when available</li>
                      </>
                    ) : channel.key === "news" ? (
                      <>
                        <li>Embargo or publication timing</li>
                        <li>Official source and media assets</li>
                        <li>Relevant market or product category</li>
                      </>
                    ) : channel.key === "business" ? (
                      <>
                        <li>Organisation name, website and primary contact</li>
                        <li>Product, target market and campaign objective</li>
                        <li>Proposed collaboration, timing and requested deliverables</li>
                        <li>Budget range or media brief, if available</li>
                      </>
                    ) : (
                      <>
                        <li>A clear subject line</li>
                        <li>Relevant page or product link</li>
                        <li>The outcome you are requesting</li>
                      </>
                    )}
                  </ul>
                </div>

                <a
                  href={
                    channel.key === "business"
                      ? `mailto:${channel.email}?subject=MobilesX%20partnership%20enquiry`
                      : `mailto:${channel.email}`
                  }
                  className="hooks-contact-card__email"
                >
                  <FaEnvelope aria-hidden="true" />
                  {channel.email}
                </a>
              </article>
            );
          })}
        </section>

        <section className="hooks-response-note hooks-contact-partnership-note">
          <p className="hooks-eyebrow">For brands and retailers</p>
          <h2>Plan a useful partnership with MobilesX.</h2>
          <p>
            Contact the business team to discuss advertising or sponsorship,
            affiliate and merchant opportunities, launch information, or
            product-data updates. Ask for current audience information,
            available placements and pricing when you get in touch.
          </p>
          <p>
            Paid placements and sponsored activity must be identified clearly.
            A commercial relationship does not guarantee positive reviews,
            product scores, rankings or independent editorial coverage.
          </p>
          <a
            href="mailto:business@mobilesx.in?subject=MobilesX%20partnership%20enquiry"
            className="hooks-contact-card__email"
          >
            <FaBriefcase aria-hidden="true" />
            Contact the business team
          </a>
        </section>

        <section className="hooks-response-note">
          <h2>Before sending a correction</h2>

          <p>
            Product specifications can vary by region, storage variant and
            software version. Please include the manufacturer or retailer source
            that supports the correction so the team can verify it efficiently.
          </p>
        </section>
      </CompanyPageShell>
    </>
  );
};

export default Contact;

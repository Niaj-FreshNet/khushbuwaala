"use client"

import { SectionTitle } from "./SectionTitle"
import { useT } from "@/i18n/client"

export function ServicesSection() {
  const h = useT().home

  const services = [
    {
      title: h.services[0][0],
      description: h.services[0][1],
    },
    {
      title: h.services[1][0],
      description: h.services[1][1],
    },
    {
      title: h.services[2][0],
      description: h.services[2][1],
    },
    {
      title: h.services[3][0],
      description: h.services[3][1],
    },
  ]

  return (
    <section
      className="mx-auto w-full max-w-7xl 2xl:max-w-384 3xl:max-w-[1800px] px-3 sm:px-4 lg:px-6 2xl:px-8"
      aria-labelledby="services-heading"
    >
      <SectionTitle
        title={h.whyTitle}
        className="mt-6 sm:mt-8 lg:mt-10 mb-2 sm:mb-4"
      />

      <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        {services.map((service, index) => (
          <div
            key={index}
            className="rounded-2xl border border-gray-200 bg-white"
          >
            <div className="p-3 sm:p-4 h-full">

              <div>
                <h3 className="text-xs sm:text-sm font-semibold text-gray-900 leading-snug">
                  {service.title}
                </h3>
                <p className="text-xs text-gray-600 mt-1 leading-normal">
                  {service.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
import Contact from "../components/Contact"
import BackButton from "../components/BackButton"
import SEO from "../seo/SEO"
import { useTranslation } from "react-i18next"

export default function ContactPage() {
  const { t } = useTranslation()

  return (
    <>
      <SEO
        title={t("contact.title") + " — Hodiy Avto"}
        description={t("contact.description")}
        url="/contact"
        image="/logo.png"
        type="website"
        locale="uz_UZ"
      />
      <BackButton />
      <Contact />
    </>
  )
}
import About from "../components/About"
import BackButton from "../components/BackButton"
import SEO from "../seo/SEO"
import { useTranslation } from "react-i18next"

export default function AboutPage() {
  const { t } = useTranslation()

  return (
    <>
      <SEO
        title={t("about.title") + " — Hodiy Avto"}
        description={t("about.description")}
        url="/about"
        image="/logo.png"
        type="website"
        locale="uz_UZ"
      />
      <BackButton />
      <About />
    </>
  )
}
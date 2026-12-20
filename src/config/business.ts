/**
 * Public business identity — rendered on the store contact page, store footer
 * and used by merchant/SEO markup. Google Merchant Center requires verifiable
 * business contact details; fill `phone` and `addressLines` with the real
 * business details before submitting the product feed.
 */
export const BUSINESS = {
  name: "Milo's Pet World",
  email: "store@milospetworld.com",
  /** E.164 format preferred, e.g. "+1 555 123 4567". Empty = not shown. */
  phone: "",
  /** One line per array entry, e.g. ["123 Main St", "Austin, TX 78701"]. */
  addressLines: [] as string[],
  /** ISO country code of the registered business address, e.g. "US". */
  addressCountry: "",
};

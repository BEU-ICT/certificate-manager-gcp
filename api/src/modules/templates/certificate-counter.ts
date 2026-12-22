/**
 * Narrow port the templates module needs from the certificates module: how many certificates
 * were issued with a template version. `src/services.ts` wires it to the certificate repository.
 */
export interface TemplateCertificateCounter {
  countByTemplate(reference: string): Promise<number>;
}

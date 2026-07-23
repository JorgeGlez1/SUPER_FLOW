const SupportFlowPDF = (() => {
  async function generate(options) {
    await SupportFlowData.downloadReportPdf({
      from: options.from || undefined,
      to: options.to || undefined,
      estado: options.status || undefined
    });
  }

  return { generate };
})();

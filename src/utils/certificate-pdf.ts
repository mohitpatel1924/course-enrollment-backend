import PDFDocument from "pdfkit";

interface CertificateDetails {
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  duration: number;
  completedAt: Date;
  issuedAt: Date;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function generateCertificatePDF(
  details: CertificateDetails
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 40,
      info: {
        Title: "Certificate of Completion",
        Author: "Course Enrollment Platform",
        Subject: details.courseTitle,
      },
    });

    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    const width = doc.page.width;
    const height = doc.page.height;

    const navy = "#14213D";
    const gold = "#B89745";
    const gray = "#64748B";

    const centered = {
      width: width - 120,
      align: "center" as const,
    };

    // Certificate borders
    doc
      .lineWidth(3)
      .strokeColor(navy)
      .rect(25, 25, width - 50, height - 50)
      .stroke();

    doc
      .lineWidth(1)
      .strokeColor(gold)
      .rect(35, 35, width - 70, height - 70)
      .stroke();

    doc
      .font("Helvetica-Bold")
      .fontSize(16)
      .fillColor(navy)
      .text("COURSE ENROLLMENT PLATFORM", 60, 65, centered);

    doc
      .font("Times-Bold")
      .fontSize(38)
      .fillColor(navy)
      .text("CERTIFICATE", 60, 105, centered);

    doc
      .font("Helvetica")
      .fontSize(18)
      .fillColor(gold)
      .text("OF COMPLETION", 60, 150, centered);

    doc
      .font("Helvetica")
      .fontSize(14)
      .fillColor(gray)
      .text("This certificate is proudly presented to", 60, 205, centered);

    // Student name
    doc
      .font("Times-Bold")
      .fontSize(32)
      .fillColor(navy)
      .text(details.studentName, 60, 240, {
        ...centered,
        height: 65,
        ellipsis: true,
      });

    doc
      .strokeColor(gold)
      .lineWidth(1)
      .moveTo(width / 2 - 180, 310)
      .lineTo(width / 2 + 180, 310)
      .stroke();

    doc
      .font("Helvetica")
      .fontSize(14)
      .fillColor(gray)
      .text("For successfully completing the course", 60, 325, centered);

    // Course information
    doc
      .font("Helvetica-Bold")
      .fontSize(22)
      .fillColor(navy)
      .text(details.courseTitle, 60, 355, {
        ...centered,
        height: 55,
        ellipsis: true,
      });

    doc
      .font("Helvetica")
      .fontSize(12)
      .fillColor(gray)
      .text(
        `Course Duration: ${details.duration} Days`,
        60,
        420,
        centered
      );

    doc.text(
      `Completed on: ${formatDate(details.completedAt)}`,
      60,
      442,
      centered
    );

    // Certificate issue information
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(navy)
      .text("Date of Issue", 75, 485, {
        width: 180,
        align: "center",
      });

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor(gray)
      .text(formatDate(details.issuedAt), 75, 503, {
        width: 180,
        align: "center",
      });

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(navy)
      .text("Digitally Generated", width - 255, 485, {
        width: 180,
        align: "center",
      });

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(gray)
      .text("Course Enrollment Platform", width - 255, 503, {
        width: 180,
        align: "center",
      });

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(gray)
      .text(
        `Certificate ID: ${details.certificateNumber}`,
        60,
        540,
        centered
      );

    doc.end();
  });
}
import PDFDocument from "pdfkit";
import { PassThrough } from "stream";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { getDualDateForPDF } from "../utils/nepaliDateConverter.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface TicketData {
  bookingGroupId: string;
  bookedAt: string;
  user: {
    name: string;
    email: string;
  };
  trip: {
    tripDate: string;
    tripStatus: string;
  };
  bus: {
    busNumber: string;
    name: string;
    type: string;
    managerPhone?: string | null;
  };
  route: {
    from: {
      name: string;
      city: string;
      departureTime: string | null;
    };
    to: {
      name: string;
      city: string;
      arrivalTime: string | null;
    };
  };
  boardingPoint: {
    name: string;
    landmark: string | null;
    time: string;
  } | null;
  droppingPoint: {
    name: string;
    landmark: string | null;
    time: string;
  } | null;
  seats: Array<{
    seatNumber: string;
    seatLevel: string;
    seatType: string;
    fare: number;
    passenger: {
      name: string;
      age: number;
      gender: string;
    };
  }>;
  pricing: {
    totalPrice: number;
    discountAmount: number;
    finalPrice: number;
    couponCode?: string; // Made optional
  };
  payment?:
    | {
        method: string;
        amountPaid: number;
        currency: string;
      }
    | undefined;
  status: string;
}

/**
 * Generate PDF ticket for a booking
 * Returns a Buffer containing the PDF data
 * Designed to fit on a single page with beautiful, modern layout
 */
export async function generateTicketPDF(
  ticketData: TicketData
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      // ---- Responsive layout: page HEIGHT is computed from the content so the
      // ticket adjusts to the number of seats (no wasted whitespace, footer always
      // sits at the very bottom). Width stays A4 (595pt). ----
      const pageWidth = 595;
      const margin = 40;
      const contentWidth = pageWidth - 2 * margin;

      const toNum = (v: unknown): number => {
        const n = typeof v === "number" ? v : parseFloat(String(v));
        return Number.isFinite(n) ? n : 0;
      };

      const seatCount = Math.max(1, ticketData.seats?.length || 1);
      const hasDiscount = toNum(ticketData.pricing?.discountAmount) > 0;

      // Vertical rhythm — shared by the height calc and the drawing below so they
      // always agree. Bumped journey/boarding gaps for more breathing room.
      const INFO_GAP = 80;
      const JOURNEY_GAP = 126;
      const BOARDING_GAP = 84;
      const ROW_H = 16;
      const PAYMENT_H = hasDiscount ? 96 : 80;
      const POLICY_LINE_H = 11.5;
      const POLICY_HEADER_H = 20;
      const POLICY_LINES = 6;
      const POLICY_BLOCK_H = POLICY_HEADER_H + 8 + POLICY_LINES * POLICY_LINE_H;

      // Walk the same flow used when drawing, to size the page exactly to content.
      let yCalc = 120; // first content y (below the 100pt header band)
      yCalc += INFO_GAP;
      yCalc += 35 + JOURNEY_GAP;
      yCalc += 35 + BOARDING_GAP;
      yCalc += 35 + 15 + 10; // passenger header + table head + divider
      yCalc += seatCount * ROW_H;
      yCalc += 12; // gap after rows
      yCalc += PAYMENT_H;
      yCalc += 14; // gap before policy
      yCalc += POLICY_BLOCK_H;
      yCalc += 12 + 18 + 22; // footer gap + footer text + bottom padding
      const pageHeight = Math.round(yCalc);

      const doc = new PDFDocument({
        size: [pageWidth, pageHeight],
        margins: { top: 40, bottom: 0, left: 40, right: 40 },
        bufferPages: true,
      });

      // Register fonts
      const fontPath = path.join(__dirname, "..", "assets", "fonts");
      const regularFontPath = path.join(fontPath, "Roboto-Regular.ttf");
      const boldFontPath = path.join(fontPath, "Roboto-Bold.ttf");

      doc.registerFont("Roboto-Regular", regularFontPath);
      doc.registerFont("Roboto-Bold", boldFontPath);

      // Devanagari (Nepali) fonts for the bilingual policy section
      try {
        doc.registerFont(
          "Noto-Deva",
          path.join(fontPath, "NotoSansDevanagari-Regular.ttf")
        );
        doc.registerFont(
          "Noto-Deva-Bold",
          path.join(fontPath, "NotoSansDevanagari-Bold.ttf")
        );
      } catch (e) {
        // If Devanagari fonts are missing, fall back to Roboto so the PDF still renders
        doc.registerFont("Noto-Deva", regularFontPath);
        doc.registerFont("Noto-Deva-Bold", boldFontPath);
      }

      // No auto page breaks — the page is already sized to fit the content.
      doc.page.margins.bottom = 0;

      const buffers: Buffer[] = [];
      doc.on("data", buffers.push.bind(buffers));
      doc.on("end", () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
      doc.on("error", reject);

      // --- Helper Functions ---
      const drawSectionHeader = (text: string, y: number) => {
        doc.roundedRect(margin, y, contentWidth, 25, 4).fill("#f1f5f9");
        doc
          .fillColor("#334155")
          .font("Roboto-Bold")
          .fontSize(10)
          .text(text.toUpperCase(), margin + 10, y + 8);
      };

      const drawLabelValue = (
        label: string,
        value: string,
        x: number,
        y: number,
        width: number
      ) => {
        doc
          .font("Roboto-Regular")
          .fontSize(8)
          .fillColor("#64748b")
          .text(label, x, y);
        doc
          .font("Roboto-Bold")
          .fontSize(10)
          .fillColor("#0f172a")
          .text(value, x, y + 12, { width: width, ellipsis: true });
      };

      const formatDualPrice = (amountInNPR: unknown) => {
        // Using 0.625 rate to match system-wide configuration
        const npr = toNum(amountInNPR);
        const amountInINR = (npr * 0.625).toFixed(2);
        return `NPR ${npr.toFixed(2)} / INR ${amountInINR}`;
      };

      // ==================== HEADER ====================
      // Blue Header Bar - Matching Navbar (Indigo 700)
      doc.rect(0, 0, pageWidth, 100).fill("#4338ca");

      // Logo & Title Centered
      const logoSize = 50;
      const title = "Go Gantabya";
      doc.font("Roboto-Bold").fontSize(24);
      const titleWidth = doc.widthOfString(title);
      const totalHeaderWidth = logoSize + 15 + titleWidth;
      const startX = (pageWidth - totalHeaderWidth) / 2;

      // Logo - Circular
      try {
        const logoPath = path.join(
          __dirname,
          "..",
          "..",
          "..",
          "gantabya_front",
          "public",
          "buslogo.jpg"
        );

        // Check if file exists before trying to process it
        if (fs.existsSync(logoPath)) {
          doc.save();
          try {
            doc
              .circle(startX + logoSize / 2, 30 + logoSize / 2, logoSize / 2)
              .clip();
            doc.image(logoPath, startX, 30, {
              width: logoSize,
              height: logoSize,
            });
          } finally {
            // Always restore the graphics state to prevent clipping issues
            doc.restore();
          }
        } else {
          throw new Error("Logo file not found");
        }
      } catch (e) {
        // Fallback if image fails - just a circle
        doc
          .circle(startX + logoSize / 2, 30 + logoSize / 2, logoSize / 2)
          .fill("#ffffff");
      }

      // Title
      doc
        .fillColor("#ffffff")
        .fontSize(24)
        .text(title, startX + logoSize + 15, 38);

      doc
        .fontSize(10)
        .fillColor("#e0e7ff") // Lighter indigo for subtitle
        .text(
          `${ticketData.bus.name || "Bus"} • ${ticketData.bus.busNumber || "--"}`,
          startX + logoSize + 15,
          65
        );

      // ==================== TICKET INFO BAR ====================
      let currentY = 120;

      // Container Border
      doc
        .roundedRect(margin, currentY, contentWidth, 60, 8)
        .strokeColor("#e2e8f0")
        .lineWidth(1)
        .stroke();

      // 4 Columns: Booking ID | Booked By | Booked On | Status
      const colW = contentWidth / 4;

      const bookedOnDual = getDualDateForPDF(ticketData.bookedAt);

      drawLabelValue(
        "Booking Reference",
        ticketData.bookingGroupId.substring(0, 8).toUpperCase(),
        margin + 15,
        currentY + 15,
        colW - 20
      );
      drawLabelValue(
        "Booked By",
        ticketData.user.name,
        margin + colW + 15,
        currentY + 15,
        colW - 20
      );
      drawLabelValue(
        "Booked On",
        bookedOnDual.ad,
        margin + 2 * colW + 15,
        currentY + 15,
        colW - 20
      );

      // Status Badge
      const statusColor =
        ticketData.status === "CONFIRMED" ? "#22c55e" : "#ef4444";
      doc
        .roundedRect(margin + 3 * colW + 15, currentY + 15, 80, 25, 4)
        .fill(statusColor);
      doc
        .fillColor("#ffffff")
        .font("Roboto-Bold")
        .fontSize(10)
        .text(ticketData.status, margin + 3 * colW + 15, currentY + 22, {
          width: 80,
          align: "center",
        });

      currentY += 80;

      // ==================== JOURNEY DETAILS ====================
      drawSectionHeader("Journey Information", currentY);
      currentY += 35;

      // Bus Details (Left) & Route Details (Right)
      const midPoint = pageWidth / 2;

      // Bus Info
      drawLabelValue(
        "Bus Operator",
        ticketData.bus.name,
        margin + 10,
        currentY,
        150
      );
      drawLabelValue(
        "Bus Number",
        ticketData.bus.busNumber,
        margin + 10,
        currentY + 30,
        150
      );
      drawLabelValue(
        "Bus Type",
        ticketData.bus.type,
        margin + 10,
        currentY + 60,
        150
      );
      drawLabelValue(
        "Bus Manager",
        ticketData.bus.managerPhone || "N/A",
        margin + 10,
        currentY + 90,
        150
      );

      // Route Arrow (Simple ASCII) - Removed as per request

      // Route Info
      drawLabelValue(
        "From",
        ticketData.route.from.city,
        midPoint + 20,
        currentY,
        150
      );
      drawLabelValue(
        "To",
        ticketData.route.to.city,
        midPoint + 20,
        currentY + 30,
        150
      );

      // Travel Date with dual calendar
      const travelDateDual = getDualDateForPDF(ticketData.trip.tripDate);
      doc
        .font("Roboto-Regular")
        .fontSize(8)
        .fillColor("#64748b")
        .text("Travel Date", midPoint + 20, currentY + 60);
      doc
        .font("Roboto-Bold")
        .fontSize(10)
        .fillColor("#0f172a")
        .text(travelDateDual.ad, midPoint + 20, currentY + 72, {
          width: 200,
          ellipsis: true,
        });
      currentY += JOURNEY_GAP;

      // ==================== BOARDING & DROPPING ====================
      drawSectionHeader("Boarding & Dropping", currentY);
      currentY += 35;

      // Boarding (Left)
      doc
        .font("Roboto-Bold")
        .fontSize(11)
        .fillColor("#0f172a")
        .text("Boarding Point", margin + 10, currentY + 2);
      if (ticketData.boardingPoint) {
        doc
          .font("Roboto-Bold")
          .fontSize(12)
          .fillColor("#4338ca") // Indigo
          .text(ticketData.boardingPoint.time, margin + 10, currentY + 20);
        doc
          .font("Roboto-Regular")
          .fontSize(10)
          .fillColor("#334155")
          .text(ticketData.boardingPoint.name, margin + 10, currentY + 38, {
            width: 200,
          });
        if (ticketData.boardingPoint.landmark) {
          doc
            .fontSize(9)
            .fillColor("#64748b")
            .text(
              ticketData.boardingPoint.landmark,
              margin + 10,
              currentY + 52,
              { width: 200 }
            );
        }
      }

      // Dropping (Right)
      doc
        .font("Roboto-Bold")
        .fontSize(11)
        .fillColor("#0f172a")
        .text("Dropping Point", midPoint + 20, currentY + 2);
      if (ticketData.droppingPoint) {
        doc
          .font("Roboto-Bold")
          .fontSize(12)
          .fillColor("#4338ca") // Indigo
          .text(ticketData.droppingPoint.time, midPoint + 20, currentY + 20);
        doc
          .font("Roboto-Regular")
          .fontSize(10)
          .fillColor("#334155")
          .text(ticketData.droppingPoint.name, midPoint + 20, currentY + 38, {
            width: 200,
          });
        if (ticketData.droppingPoint.landmark) {
          doc
            .fontSize(9)
            .fillColor("#64748b")
            .text(
              ticketData.droppingPoint.landmark,
              midPoint + 20,
              currentY + 52,
              { width: 200 }
            );
        }
      }

      currentY += BOARDING_GAP;

      // ==================== PASSENGERS ====================
      drawSectionHeader("Passenger Details", currentY);
      currentY += 35;

      // Table Header
      const tableHeaders = ["Seat No.", "Passenger Name", "Age", "Gender", "Type"];
      const colWidths = [60, 200, 50, 80, 90];
      let x = margin + 10;

      doc.font("Roboto-Bold").fontSize(9).fillColor("#64748b");
      tableHeaders.forEach((h, i) => {
        doc.text(h, x, currentY);
        x += colWidths[i] || 0;
      });

      currentY += 15;
      doc
        .moveTo(margin, currentY)
        .lineTo(pageWidth - margin, currentY)
        .strokeColor("#e2e8f0")
        .stroke();
      currentY += 10;

      // Rows
      doc.font("Roboto-Regular").fontSize(10).fillColor("#0f172a");
      ticketData.seats.forEach((seat) => {
        x = margin + 10;
        doc.font("Roboto-Bold").text(seat.seatNumber, x, currentY);
        x += colWidths[0] || 0;
        doc.font("Roboto-Regular").text(seat.passenger.name, x, currentY);
        x += colWidths[1] || 0;
        doc.text(seat.passenger.age.toString(), x, currentY);
        x += colWidths[2] || 0;
        doc.text(seat.passenger.gender, x, currentY);
        x += colWidths[3] || 0;
        doc.text(`${seat.seatLevel} ${seat.seatType}`, x, currentY);

        currentY += ROW_H;
      });

      currentY += 12;

      // ==================== PAYMENT ====================
      // Left aligned payment box as requested
      const paymentBoxWidth = 250;
      const paymentBoxX = margin; // Moved to left margin
      const paymentBoxHeight = PAYMENT_H;
      const paymentBoxTop = currentY;

      doc
        .roundedRect(paymentBoxX, currentY, paymentBoxWidth, paymentBoxHeight, 8)
        .fill("#f8fafc");

      let payY = currentY + 15;
      const drawPayRow = (
        label: string,
        amount: string,
        isBold: boolean = false,
        color: string = "#0f172a"
      ) => {
        doc
          .font(isBold ? "Roboto-Bold" : "Roboto-Regular")
          .fontSize(10)
          .fillColor("#334155")
          .text(label, paymentBoxX + 15, payY);
        doc
          .font(isBold ? "Roboto-Bold" : "Roboto-Regular")
          .fontSize(10)
          .fillColor(color)
          .text(amount, paymentBoxX + 15, payY, {
            width: paymentBoxWidth - 30,
            align: "right",
          });
        payY += 20;
      };

      drawPayRow("Total Fare", formatDualPrice(ticketData.pricing.totalPrice));
      if (ticketData.pricing.discountAmount > 0) {
        drawPayRow(
          "Discount",
          `-${formatDualPrice(ticketData.pricing.discountAmount)}`,
          false,
          "#22c55e"
        );
      }
      doc
        .moveTo(paymentBoxX + 15, payY - 5)
        .lineTo(paymentBoxX + paymentBoxWidth - 15, payY - 5)
        .strokeColor("#cbd5e1")
        .stroke();

      // Final Amount (Dual Currency)
      drawPayRow(
        "Total Payable",
        formatDualPrice(ticketData.pricing.finalPrice),
        true,
        "#4338ca"
      );

      // Payment Method & Actual Paid Amount
      if (ticketData.payment) {
        payY += 5;
        const payMethod = ticketData.payment.method || "N/A";
        const payCurrency = ticketData.payment.currency || "NPR";
        doc
          .fontSize(9)
          .fillColor("#64748b")
          .text(`Paid via ${payMethod}`, paymentBoxX + 15, payY);

        const paidAmountStr = `${payCurrency} ${toNum(
          ticketData.payment.amountPaid
        ).toFixed(2)}`;
        doc
          .font("Roboto-Bold")
          .fontSize(9)
          .fillColor("#0f172a")
          .text(paidAmountStr, paymentBoxX + 15, payY, {
            width: paymentBoxWidth - 30,
            align: "right",
          });
      }

      // ==================== REFUND & TRIP POLICY (Bilingual) ====================
      // English (left) | divider | Nepali (right). Flows right after the payment
      // box — the page height was sized to fit it exactly (no whitespace).
      const englishPolicy = [
        "No refund on cancellation once booked.",
        "Go Gantabya confirms and validates your seat.",
        "Support: contact@gogantabya.com",
        "Baggage extra; children 5+ pay full fare.",
        "Reschedules possible for strikes or breakdown.",
        "Drop-off / arrival times are estimates only.",
      ];
      const nepaliPolicy = [
        "रद्द गरेमा रिफन्ड छैन; टिकट फिर्ता हुँदैन।",
        "गो गन्तब्यले सिट पुष्टि र मान्य गर्छ।",
        "सहयोग: माथिको स्टाफलाई सम्पर्क गर्नुहोस्।",
        "सामान अतिरिक्त; ५ वर्षमाथि पूर्ण भाडा।",
        "बन्द वा खराबीमा यात्रा पुनर्निर्धारण हुनसक्छ।",
        "ड्रप/आगमन समय अनुमानित मात्र हो।",
      ];

      const policyY = paymentBoxTop + paymentBoxHeight + 14;

      // Section header bar with bilingual title
      doc
        .roundedRect(margin, policyY, contentWidth, POLICY_HEADER_H, 4)
        .fill("#e2e8f0");
      doc
        .fillColor("#0f172a")
        .font("Roboto-Bold")
        .fontSize(10)
        .text("REFUND & TRIP POLICY", margin + 8, policyY + 6);
      doc
        .font("Noto-Deva-Bold")
        .fontSize(10)
        .fillColor("#0f172a")
        .text("रिफन्ड तथा यात्रा नीति", margin + 8, policyY + 5, {
          width: contentWidth - 16,
          align: "right",
        });

      const policyBodyTop = policyY + POLICY_HEADER_H + 8;
      const colGap = 18;
      const policyColW = (contentWidth - colGap) / 2;
      const leftColX = margin;
      const rightColX = margin + policyColW + colGap;
      const policyColor = "#0f172a"; // dark for visibility

      // English column — larger & dark, regular weight (lighter than the header)
      doc.font("Roboto-Regular").fontSize(7.5).fillColor(policyColor);
      englishPolicy.forEach((line, i) => {
        doc.text(`•  ${line}`, leftColX, policyBodyTop + i * POLICY_LINE_H, {
          width: policyColW,
          lineGap: 0,
          lineBreak: false,
          ellipsis: true,
        });
      });

      // Nepali column — bullet drawn in Roboto (Devanagari font lacks the • glyph)
      nepaliPolicy.forEach((line, i) => {
        const ly = policyBodyTop + i * POLICY_LINE_H;
        doc
          .font("Roboto-Regular")
          .fontSize(7.5)
          .fillColor(policyColor)
          .text("•", rightColX, ly, { lineBreak: false });
        doc
          .font("Noto-Deva")
          .fontSize(7.5)
          .fillColor(policyColor)
          .text(line, rightColX + 11, ly, {
            width: policyColW - 11,
            lineGap: 0,
            lineBreak: false,
            ellipsis: true,
          });
      });

      const policyBottom = policyBodyTop + englishPolicy.length * POLICY_LINE_H;

      // Vertical divider between the two language columns
      const dividerX = margin + policyColW + colGap / 2;
      doc
        .moveTo(dividerX, policyBodyTop - 2)
        .lineTo(dividerX, policyBottom)
        .strokeColor("#cbd5e1")
        .lineWidth(0.5)
        .stroke();

      // ==================== FOOTER ====================
      // Flows just below the policy; the page ends right after it.
      const footerY = policyBottom + 12;
      doc
        .font("Roboto-Bold")
        .fontSize(12)
        .fillColor("#475569")
        .text("Have a safe journey!", margin, footerY, {
          width: contentWidth,
          align: "center",
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export interface BusDateReportData {
  dateLabel: string;
  bus: {
    busNumber: string;
    name: string;
    type?: string;
    route: string;
  };
  summary: {
    totalBookings: number;
    seatsBooked: number;
    totalSeats: number;
    totalRevenue: number;
  };
  rows: Array<{
    passengerName: string;
    age: number | null;
    gender: string | null;
    phone: string | null;
    seatNumber: string;
    seatLevel: string;
    seatType: string;
    route: string;
    boarding: string;
    dropping: string;
    amount: number;
    paymentMethod: string;
    paymentStatus: string;
  }>;
}

/**
 * Generate a PDF report of all confirmed bookings for a single bus on a single date.
 * Unlike the ticket, this report may span multiple pages (it's a tabular report).
 */
export async function generateBusDateReportPDF(
  data: BusDateReportData
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 40, bottom: 0, left: 40, right: 40 },
        bufferPages: true,
      });
      // Page breaks are handled manually below; disabling the bottom margin
      // stops absolutely-positioned footers from spawning extra blank pages.
      doc.page.margins.bottom = 0;

      const fontPath = path.join(__dirname, "..", "assets", "fonts");
      doc.registerFont(
        "Roboto-Regular",
        path.join(fontPath, "Roboto-Regular.ttf")
      );
      doc.registerFont("Roboto-Bold", path.join(fontPath, "Roboto-Bold.ttf"));

      const buffers: Buffer[] = [];
      doc.on("data", buffers.push.bind(buffers));
      doc.on("end", () => resolve(Buffer.concat(buffers)));
      doc.on("error", reject);

      const pageWidth = 595;
      const margin = 40;
      const contentWidth = pageWidth - 2 * margin;

      const toNum = (v: unknown): number => {
        const n = typeof v === "number" ? v : parseFloat(String(v));
        return Number.isFinite(n) ? n : 0;
      };
      const npr = (v: unknown) => `NPR ${toNum(v).toFixed(0)}`;
      // Roboto has no U+2192 arrow glyph; swap it for one it does have.
      const arrow = (s: string) => (s || "").replace(/→/g, "›");

      // ===== Header =====
      doc.rect(0, 0, pageWidth, 70).fill("#4338ca");
      doc
        .fillColor("#ffffff")
        .font("Roboto-Bold")
        .fontSize(18)
        .text("Booking Report", margin, 18);
      doc
        .font("Roboto-Regular")
        .fontSize(10)
        .fillColor("#e0e7ff")
        .text(
          `${data.bus.name} • ${data.bus.busNumber}${
            data.bus.type ? ` • ${data.bus.type}` : ""
          }`,
          margin,
          42
        );
      doc
        .font("Roboto-Bold")
        .fontSize(11)
        .fillColor("#ffffff")
        .text(data.dateLabel, margin, 18, {
          width: contentWidth,
          align: "right",
        });
      doc
        .font("Roboto-Regular")
        .fontSize(9)
        .fillColor("#e0e7ff")
        .text(arrow(data.bus.route), margin, 44, {
          width: contentWidth,
          align: "right",
        });

      // ===== Summary band =====
      let y = 86;
      const stats: Array<[string, string]> = [
        ["Total Bookings", String(data.summary.totalBookings)],
        [
          "Seats Booked",
          `${data.summary.seatsBooked} / ${data.summary.totalSeats}`,
        ],
        ["Total Revenue", npr(data.summary.totalRevenue)],
      ];
      const statW = contentWidth / stats.length;
      doc.roundedRect(margin, y, contentWidth, 40, 6).fill("#f1f5f9");
      stats.forEach((s, i) => {
        const sx = margin + i * statW + 12;
        doc
          .font("Roboto-Regular")
          .fontSize(8)
          .fillColor("#64748b")
          .text(s[0], sx, y + 8);
        doc
          .font("Roboto-Bold")
          .fontSize(13)
          .fillColor("#0f172a")
          .text(s[1], sx, y + 20);
      });
      y += 56;

      // ===== Table =====
      const cols = [
        { key: "passenger", label: "Passenger", w: 96 },
        { key: "phone", label: "Phone", w: 68 },
        { key: "seat", label: "Seat", w: 48 },
        { key: "route", label: "Route", w: 92 },
        { key: "board", label: "Boarding", w: 56 },
        { key: "drop", label: "Dropping", w: 55 },
        { key: "amount", label: "Amount", w: 50 },
        { key: "pay", label: "Payment", w: 50 },
      ];

      const drawTableHeader = () => {
        doc.roundedRect(margin, y, contentWidth, 20, 3).fill("#e2e8f0");
        let cx = margin + 6;
        doc.font("Roboto-Bold").fontSize(7.5).fillColor("#334155");
        cols.forEach((c) => {
          doc.text(c.label.toUpperCase(), cx, y + 6, {
            width: c.w - 6,
            ellipsis: true,
            lineBreak: false,
          });
          cx += c.w;
        });
        y += 24;
      };

      drawTableHeader();

      const pageBottom = 842 - 50;
      if (data.rows.length === 0) {
        doc
          .font("Roboto-Regular")
          .fontSize(10)
          .fillColor("#64748b")
          .text("No confirmed bookings for this bus on this date.", margin, y + 6);
      }

      doc.font("Roboto-Regular").fontSize(8).fillColor("#0f172a");
      data.rows.forEach((r, idx) => {
        const rowHeight = 26;
        if (y + rowHeight > pageBottom) {
          doc.addPage();
          y = 50;
          drawTableHeader();
          doc.font("Roboto-Regular").fontSize(8).fillColor("#0f172a");
        }

        // Zebra background
        if (idx % 2 === 1) {
          doc.rect(margin, y - 2, contentWidth, rowHeight).fill("#f8fafc");
        }

        let cx = margin + 6;
        const cell = (
          text: string,
          w: number,
          opts: { bold?: boolean; color?: string; size?: number } = {}
        ) => {
          doc
            .font(opts.bold ? "Roboto-Bold" : "Roboto-Regular")
            .fontSize(opts.size ?? 8)
            .fillColor(opts.color ?? "#0f172a")
            .text(text, cx, y, { width: w - 6, ellipsis: true, lineBreak: false });
          cx += w;
        };

        cell(r.passengerName || "-", cols[0]!.w, { bold: true });
        // age/gender subline under passenger
        doc
          .font("Roboto-Regular")
          .fontSize(6.5)
          .fillColor("#64748b")
          .text(
            `${r.age ?? "-"} / ${r.gender ?? "-"}`,
            margin + 6,
            y + 11,
            { width: cols[0]!.w - 6, ellipsis: true, lineBreak: false }
          );
        cell(r.phone || "-", cols[1]!.w);
        cell(
          `${r.seatNumber} (${(r.seatLevel || "")[0] || "-"}-${
            (r.seatType || "")[0] || "-"
          })`,
          cols[2]!.w
        );
        cell(arrow(r.route) || "-", cols[3]!.w, { size: 7 });
        cell(r.boarding || "-", cols[4]!.w, { size: 7 });
        cell(r.dropping || "-", cols[5]!.w, { size: 7 });
        cell(npr(r.amount), cols[6]!.w, { bold: true });
        cell(`${r.paymentStatus}\n${r.paymentMethod}`, cols[7]!.w, { size: 6.5 });

        y += rowHeight;
        doc
          .moveTo(margin, y - 3)
          .lineTo(pageWidth - margin, y - 3)
          .strokeColor("#eef2f7")
          .lineWidth(0.5)
          .stroke();
      });

      // ===== Page footers =====
      const range = doc.bufferedPageRange();
      for (let i = 0; i < range.count; i++) {
        doc.switchToPage(range.start + i);
        doc
          .font("Roboto-Regular")
          .fontSize(8)
          .fillColor("#94a3b8")
          .text(
            `Go Gantabya • Generated ${new Date().toLocaleString("en-IN")}`,
            margin,
            842 - 30,
            { width: contentWidth / 2, lineBreak: false }
          );
        doc.text(
          `Page ${i + 1} of ${range.count}`,
          margin + contentWidth / 2,
          842 - 30,
          { width: contentWidth / 2, align: "right", lineBreak: false }
        );
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Helper to convert PDF stream to buffer
 */
export function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const buffers: Buffer[] = [];
    stream.on("data", (chunk) => buffers.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(buffers)));
    stream.on("error", reject);
  });
}

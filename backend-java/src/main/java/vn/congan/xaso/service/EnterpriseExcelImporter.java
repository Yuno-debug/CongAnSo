package vn.congan.xaso.service;

import org.apache.poi.ss.usermodel.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import vn.congan.xaso.entity.Enterprise;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Doc truc tiep file Excel danh sach doanh nghiep KCN Bac Dong Phu (.xls/.xlsx) tu thu muc cuc bo
 * hoac tu tinh nang upload bao mat 2FA cua Truong don (khong dua SDT that vao source code GitHub).
 */
@Service
public class EnterpriseExcelImporter {

    private static final Logger log = LoggerFactory.getLogger(EnterpriseExcelImporter.class);

    public List<Enterprise> importFromXls(Path xlsPath) {
        if (xlsPath == null || !Files.exists(xlsPath)) {
            log.info("Khong tim thay file Excel doanh nghiep tai {}, dung du lieu mau an toan.", xlsPath);
            return new ArrayList<>();
        }
        try (InputStream is = Files.newInputStream(xlsPath)) {
            return importFromStream(is);
        } catch (Exception ex) {
            log.warn("Loi doc file Excel doanh nghiep {}: {}", xlsPath, ex.getMessage());
            return new ArrayList<>();
        }
    }

    public List<Enterprise> importFromStream(InputStream is) {
        List<Enterprise> list = new ArrayList<>();
        DataFormatter fmt = new DataFormatter();
        String currentZoneCode = "KHU_A_TMDV";
        String currentZoneName = "Khu A - Thương mại Dịch vụ";

        try (Workbook wb = WorkbookFactory.create(is)) {
            Sheet sheet = wb.getSheetAt(0);
            Enterprise lastEnterprise = null;

            for (int r = 8; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                String colA = clean(fmt.formatCellValue(row.getCell(0)));
                String colB = clean(fmt.formatCellValue(row.getCell(1)));
                String colC = clean(fmt.formatCellValue(row.getCell(2)));
                String colD = clean(fmt.formatCellValue(row.getCell(3)));
                String colE = clean(fmt.formatCellValue(row.getCell(4)));
                String colF = clean(fmt.formatCellValue(row.getCell(5)));
                String colG = clean(fmt.formatCellValue(row.getCell(6)));
                String colH = clean(fmt.formatCellValue(row.getCell(7)));
                String colI = clean(fmt.formatCellValue(row.getCell(8)));
                String colJ = clean(fmt.formatCellValue(row.getCell(9)));

                String upperA = colA.toUpperCase();
                String upperB = colB.toUpperCase();

                // Nhan dien tieu de phan khu
                if (upperA.startsWith("I.") && upperA.contains("TM-DV")) {
                    currentZoneCode = "KHU_A_TMDV";
                    currentZoneName = "Khu A - Thương mại Dịch vụ";
                    lastEnterprise = null;
                    continue;
                }
                if (upperA.startsWith("II.") && upperA.contains("SẢN XUẤT")) {
                    currentZoneCode = "KHU_A_SX";
                    currentZoneName = "Khu A - Sản xuất Công nghiệp";
                    lastEnterprise = null;
                    continue;
                }
                if (upperA.contains("KHU B") || upperB.contains("KHU B-KCN")) {
                    currentZoneCode = "KHU_B";
                    currentZoneName = "Khu B - KCN Bắc Đồng Phú";
                    lastEnterprise = null;
                    continue;
                }
                if (upperA.startsWith("TỔNG") || upperB.startsWith("TỔNG") || upperA.equals("BẮC ĐỒNG PHÚ")) {
                    lastEnterprise = null;
                    continue;
                }

                // Dong gop (merged row) cho cung 1 doanh nghiep thue nhieu lo dat
                if (colB.isBlank() && !colE.isBlank() && lastEnterprise != null) {
                    String prevLot = lastEnterprise.getLotLocation();
                    lastEnterprise.setLotLocation(prevLot == null || prevLot.isBlank() ? colE : prevLot + "; " + colE);
                    Double extraArea = parseArea(colF);
                    if (extraArea != null) {
                        double cur = lastEnterprise.getLeasedAreaSqm() == null ? 0 : lastEnterprise.getLeasedAreaSqm();
                        lastEnterprise.setLeasedAreaSqm(Math.round((cur + extraArea) * 100.0) / 100.0);
                    }
                    continue;
                }

                if (colB.isBlank()) continue;

                Enterprise e = new Enterprise();
                e.setZoneCode(currentZoneCode);
                e.setZoneName(currentZoneName);
                e.setName(colB);
                e.setIndustry(colC.isBlank() ? "Sản xuất / Dịch vụ KCN" : colC);
                String nat = colD.isBlank() ? "Việt Nam" : colD;
                e.setNationality(nat);
                String normNat = LegalRagService.normalize(nat);
                e.setFdi(!normNat.isBlank() && !normNat.contains("viet nam"));
                e.setLotLocation(colE.isBlank() ? "Trong KCN Bắc Đồng Phú" : colE);
                e.setLeasedAreaSqm(parseArea(colF));
                e.setStatus(resolveStatus(colG, colH, colI));
                e.setContactInfo(colJ.isBlank() ? null : colJ);
                e.setNote(extractNote(colG, colH, colI));

                list.add(e);
                lastEnterprise = e;
            }
            log.info("Da nap {} doanh nghiep KCN Bac Dong Phu tu file Excel.", list.size());
        } catch (Exception ex) {
            log.warn("Loi doc luong Excel doanh nghiep: {}", ex.getMessage());
        }
        return list;
    }

    private Enterprise.OperatingStatus resolveStatus(String g, String h, String i) {
        String normG = LegalRagService.normalize(g);
        if (normG.contains("ngung")) return Enterprise.OperatingStatus.TAM_NGUNG;
        if (normG.equals("x") || normG.contains("hoat dong")) return Enterprise.OperatingStatus.DANG_HOAT_DONG;
        String normH = LegalRagService.normalize(h);
        if (normH.equals("x") || normH.contains("xd")) return Enterprise.OperatingStatus.DANG_XAY_DUNG;
        String normI = LegalRagService.normalize(i);
        if (normI.equals("x")) return Enterprise.OperatingStatus.CHUA_XAY_DUNG;
        if (normI.contains("hoat dong")) return Enterprise.OperatingStatus.DANG_HOAT_DONG;
        return Enterprise.OperatingStatus.DANG_HOAT_DONG;
    }

    private String extractNote(String g, String h, String i) {
        List<String> notes = new ArrayList<>();
        if (g.length() > 2 && !g.equalsIgnoreCase("X")) notes.add(g);
        if (h.length() > 2 && !h.equalsIgnoreCase("X")) notes.add(h);
        if (i.length() > 2 && !i.equalsIgnoreCase("X")) notes.add(i);
        return notes.isEmpty() ? null : String.join(" | ", notes);
    }

    private Double parseArea(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            String normalized = s.replace(",", "").replace(" ", "");
            return Double.parseDouble(normalized);
        } catch (Exception ignored) {
            return null;
        }
    }

    private String clean(String s) {
        if (s == null) return "";
        return s.replace("\r", " ").replace("\n", " ").replaceAll("\\s+", " ").trim();
    }
}

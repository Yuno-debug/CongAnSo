package vn.congan.xaso.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "legal_chunks")
public class LegalChunk {

    public enum Audience {
        ALL, CITIZEN, OFFICER
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 180)
    private String documentName; // Vi du: "Nghi dinh 144/2021/ND-CP"

    @Column(nullable = false, length = 120)
    private String articleRef; // Vi du: "Dieu 9 - Vi pham quy dinh ve dang ky va quan ly cu tru"

    @Column(nullable = false, length = 64)
    private String topic; // cu_tru, tthc, to_giac, vphc, vneid

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Audience audience = Audience.ALL;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(columnDefinition = "TEXT")
    private String checklistItems; // Phan cach bang '|' cho giao dien the Checklist

    @Column(length = 120)
    private String feeInfo;

    @Column(length = 120)
    private String processingTime;

    @Column(columnDefinition = "TEXT")
    private String keywords;

    public LegalChunk() {}

    public Long getId() { return id; }
    public String getDocumentName() { return documentName; }
    public void setDocumentName(String documentName) { this.documentName = documentName; }
    public String getArticleRef() { return articleRef; }
    public void setArticleRef(String articleRef) { this.articleRef = articleRef; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public Audience getAudience() { return audience; }
    public void setAudience(Audience audience) { this.audience = audience; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getChecklistItems() { return checklistItems; }
    public void setChecklistItems(String checklistItems) { this.checklistItems = checklistItems; }
    public String getFeeInfo() { return feeInfo; }
    public void setFeeInfo(String feeInfo) { this.feeInfo = feeInfo; }
    public String getProcessingTime() { return processingTime; }
    public void setProcessingTime(String processingTime) { this.processingTime = processingTime; }
    public String getKeywords() { return keywords; }
    public void setKeywords(String keywords) { this.keywords = keywords; }
}

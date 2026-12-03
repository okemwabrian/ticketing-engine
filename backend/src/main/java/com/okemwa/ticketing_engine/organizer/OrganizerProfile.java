package com.okemwa.ticketing_engine.organizer;

import com.okemwa.ticketing_engine.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "organizer_profiles")
public class OrganizerProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "seller_type", nullable = false, length = 20)
    private String sellerType = "INDIVIDUAL";

    @Column(name = "organization_name", nullable = false, length = 160)
    private String organizationName;

    @Column(name = "logo_url", columnDefinition = "TEXT")
    private String logoUrl;

    @Column(name = "short_bio", columnDefinition = "TEXT")
    private String shortBio;

    @Column(nullable = false, length = 160)
    private String location;

    @Column(nullable = false, length = 100)
    private String country = "Kenya";

    @Column(name = "mpesa_payout_type", length = 20)
    private String mpesaPayoutType = "PHONE";

    @Column(name = "mpesa_payout_number", length = 40)
    private String mpesaPayoutNumber;

    @Column(name = "agreement_signed", nullable = false)
    private boolean agreementSigned = false;

    @Column(name = "agreement_signed_name", length = 160)
    private String agreementSignedName;

    @Column(name = "agreement_signed_at")
    private Instant agreementSignedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
        if (country == null || country.isBlank()) country = "Kenya";
        if (mpesaPayoutType == null || mpesaPayoutType.isBlank()) mpesaPayoutType = "PHONE";
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getSellerType() { return sellerType; }
    public void setSellerType(String sellerType) { this.sellerType = sellerType; }
    public String getOrganizationName() { return organizationName; }
    public void setOrganizationName(String organizationName) { this.organizationName = organizationName; }
    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }
    public String getShortBio() { return shortBio; }
    public void setShortBio(String shortBio) { this.shortBio = shortBio; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getMpesaPayoutType() { return mpesaPayoutType; }
    public void setMpesaPayoutType(String mpesaPayoutType) { this.mpesaPayoutType = mpesaPayoutType; }
    public String getMpesaPayoutNumber() { return mpesaPayoutNumber; }
    public void setMpesaPayoutNumber(String mpesaPayoutNumber) { this.mpesaPayoutNumber = mpesaPayoutNumber; }
    public boolean isAgreementSigned() { return agreementSigned; }
    public void setAgreementSigned(boolean agreementSigned) { this.agreementSigned = agreementSigned; }
    public String getAgreementSignedName() { return agreementSignedName; }
    public void setAgreementSignedName(String agreementSignedName) { this.agreementSignedName = agreementSignedName; }
    public Instant getAgreementSignedAt() { return agreementSignedAt; }
    public void setAgreementSignedAt(Instant agreementSignedAt) { this.agreementSignedAt = agreementSignedAt; }
}

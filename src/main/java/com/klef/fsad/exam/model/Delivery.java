package com.klef.fsad.exam.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

@Entity
@Table(name = "delivery")
public class Delivery {

    @Id
    @NotNull(message = "Delivery ID must be provided manually")
    @Column(name = "delivery_id", nullable = false)
    private Long deliveryId;

    @NotBlank(message = "Name is required")
    @Column(nullable = false)
    private String name;

    @NotNull(message = "Date is required")
    @Column(name = "delivery_date", nullable = false)
    private LocalDate date;

    @NotBlank(message = "Status is required")
    @Column(nullable = false)
    private String status;

    private String address;

    private String customerName;

    private String phoneNumber;

    public Delivery() {
    }

    public Delivery(Long deliveryId, String name, LocalDate date, String status, String address, String customerName, String phoneNumber) {
        this.deliveryId = deliveryId;
        this.name = name;
        this.date = date;
        this.status = status;
        this.address = address;
        this.customerName = customerName;
        this.phoneNumber = phoneNumber;
    }

    public Long getDeliveryId() {
        return deliveryId;
    }

    public void setDeliveryId(Long deliveryId) {
        this.deliveryId = deliveryId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }
}

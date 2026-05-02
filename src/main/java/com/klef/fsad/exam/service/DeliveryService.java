package com.klef.fsad.exam.service;

import com.klef.fsad.exam.model.Delivery;
import com.klef.fsad.exam.repository.DeliveryRepository;
import org.springframework.stereotype.Service;

@Service
public class DeliveryService {

    private final DeliveryRepository deliveryRepository;

    public DeliveryService(DeliveryRepository deliveryRepository) {
        this.deliveryRepository = deliveryRepository;
    }

    public Delivery addDelivery(Delivery delivery) {
        if (delivery.getDeliveryId() == null) {
            throw new IllegalArgumentException("Delivery ID must be provided manually and must not be null");
        }

        if (deliveryRepository.existsById(delivery.getDeliveryId())) {
            throw new IllegalArgumentException("Delivery already exists with ID: " + delivery.getDeliveryId());
        }

        return deliveryRepository.save(delivery);
    }

    public String deleteDelivery(Long deliveryId) {
        if (!deliveryRepository.existsById(deliveryId)) {
            throw new IllegalArgumentException("Delivery not found with ID: " + deliveryId);
        }

        deliveryRepository.deleteById(deliveryId);
        return "Delivery deleted successfully with ID: " + deliveryId;
    }
}

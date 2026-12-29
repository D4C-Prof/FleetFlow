package lockin.fleetflow.storage.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PackageResponse {
    private Long id;
    private String barcode;
    private Double weight;
    private Double length;
    private Double width;
    private Double height;
    private String status;
}

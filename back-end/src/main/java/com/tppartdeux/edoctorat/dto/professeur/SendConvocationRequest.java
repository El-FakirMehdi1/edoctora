
package com.tppartdeux.edoctorat.dto.professeur;

import lombok.Data;
import java.util.List;

@Data
public class SendConvocationRequest {
    private List<Long> postulerIds;
}

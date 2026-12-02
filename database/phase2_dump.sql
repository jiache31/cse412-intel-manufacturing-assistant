-- CSE 412 Intel Chip Manufacturing Data Assistant
-- Reconstructed from the Phase 2 report using its synthetic demonstration data.
-- Import into an empty PostgreSQL database with psql -v ON_ERROR_STOP=1 -f <file>.sql.

BEGIN;

-- Phase 2 schema
CREATE TABLE simulation_run (
   run_id INTEGER PRIMARY KEY,
   run_name VARCHAR(100) NOT NULL
);

CREATE TABLE component (
 component_id INTEGER PRIMARY KEY,
     component_name VARCHAR(100) NOT NULL,
     component_type VARCHAR(30) NOT NULL
);

CREATE TABLE station (
station_id INTEGER PRIMARY KEY,
    CONSTRAINT fk_station_component
     FOREIGN KEY (station_id)
     REFERENCES component(component_id));

CREATE TABLE machine (
 machine_id INTEGER PRIMARY KEY,
 machine_type VARCHAR(50) NOT NULL,
 station_id INTEGER NOT NULL,
     CONSTRAINT fk_machine_component
      FOREIGN KEY (machine_id)
      REFERENCES component(component_id),
     CONSTRAINT fk_machine_station
      FOREIGN KEY (station_id)
      REFERENCES station(station_id)
);

CREATE TABLE transducer (
 transducer_id INTEGER PRIMARY KEY,
     CONSTRAINT fk_transducer_component
      FOREIGN KEY (transducer_id)
      REFERENCES component(component_id)
);

CREATE TABLE signal (
   signal_id INTEGER PRIMARY KEY,
   signal_name VARCHAR(100) NOT NULL,
   data_type VARCHAR(30) NOT NULL,
   phase VARCHAR(50)
);

CREATE TABLE measurement (
 run_id INTEGER NOT NULL,
 component_id INTEGER NOT NULL,
 signal_id INTEGER NOT NULL,
 measurement_time TIMESTAMP NOT NULL,
 value NUMERIC(12,3) NOT NULL,
     PRIMARY KEY (
        run_id,
        component_id,
        signal_id,
        measurement_time
     ),
     CONSTRAINT fk_measurement_run
      FOREIGN KEY (run_id)
      REFERENCES simulation_run(run_id),
     CONSTRAINT fk_measurement_component
      FOREIGN KEY (component_id)
      REFERENCES component(component_id),
     CONSTRAINT fk_measurement_signal
      FOREIGN KEY (signal_id)
      REFERENCES signal(signal_id)
);

CREATE TABLE activity_record (
 record_id BIGSERIAL PRIMARY KEY,
 machine_id INTEGER NOT NULL,
 status VARCHAR(20) NOT NULL,
 start_time TIMESTAMP NOT NULL,
 end_time TIMESTAMP NOT NULL,
     CONSTRAINT fk_activity_machine
      FOREIGN KEY (machine_id)
      REFERENCES machine(machine_id)
      ON DELETE NO ACTION,
     CONSTRAINT chk_activity_status
     CHECK (
        status IN ('active', 'idle', 'maintenance')
     ),
  CONSTRAINT chk_activity_time
   CHECK (end_time > start_time)
);

-- Phase 2 sample data
INSERT INTO simulation_run (run_id, run_name)
VALUES (1, 'Manufacturing Demo Run');

INSERT INTO component
(component_id, component_name, component_type)
VALUES
(101, 'Etching Machine', 'Machine'),
(102, 'Lithography Machine', 'Machine'),
(103, 'Deposition Machine', 'Machine'),
(104, 'Inspection Machine', 'Machine'),
(105, 'Cleaning Machine', 'Machine'),
(106, 'Ion Implantation Machine', 'Machine'),
(201, 'Production Station 1', 'Station'),
(301, 'Temperature Sensor', 'Transducer');

INSERT INTO station (station_id)
VALUES (201);

INSERT INTO transducer (transducer_id)
VALUES (301);

INSERT INTO signal
(signal_id, signal_name, data_type, phase)
VALUES
(401, 'Temperature', 'numeric', 'production'),
(402, 'Utilization', 'numeric', 'production');

INSERT INTO measurement
(run_id, component_id, signal_id, measurement_time, value)
VALUES
(1, 301, 401, '2026-10-20 08:00:00', 72.500),
(1, 301, 401, '2026-10-20 09:00:00', 74.100),
(1, 101, 402, '2026-10-20 12:00:00', 79.170);

INSERT INTO machine
(machine_id, machine_type, station_id)
VALUES
(101, 'Etching', 201),
(102, 'Lithography', 201),
(103, 'Deposition', 201),
(104, 'Inspection', 201),
(105, 'Cleaning', 201),
(106, 'Ion Implantation', 201);

INSERT INTO activity_record (machine_id, status, start_time, end_time) VALUES
(101, 'active',  '2026-10-20 08:00:00', '2026-10-20 09:00:00'),
(101, 'idle',   '2026-10-20 09:00:00', '2026-10-20 09:20:00'),
(101, 'active',  '2026-10-20 09:20:00', '2026-10-20 10:30:00'),
(101, 'idle',   '2026-10-20 10:30:00', '2026-10-20 11:00:00'),
(101, 'active',  '2026-10-20 11:00:00', '2026-10-20 12:00:00'),
(102, 'active',    '2026-10-20 08:00:00', '2026-10-20 08:45:00'),
(102, 'idle',     '2026-10-20 08:45:00', '2026-10-20 09:30:00'),
(102, 'active',    '2026-10-20 09:30:00', '2026-10-20 10:00:00'),
(102, 'idle',     '2026-10-20 10:00:00', '2026-10-20 10:40:00'),
(102, 'active',    '2026-10-20 10:40:00', '2026-10-20 12:00:00'),
(103, 'active',    '2026-10-20 08:00:00', '2026-10-20 09:30:00'),
(103, 'idle',     '2026-10-20 09:30:00', '2026-10-20 09:45:00'),
(103, 'active',    '2026-10-20 09:45:00', '2026-10-20 11:00:00'),
(103, 'idle',     '2026-10-20 11:00:00', '2026-10-20 11:10:00'),
(103, 'active',    '2026-10-20 11:10:00', '2026-10-20 12:00:00'),
(104, 'active',    '2026-10-20 08:00:00', '2026-10-20 08:30:00'),
(104, 'idle',     '2026-10-20 08:30:00', '2026-10-20 09:30:00'),
(104, 'active',    '2026-10-20 09:30:00', '2026-10-20 10:30:00'),
(104, 'idle',     '2026-10-20 10:30:00', '2026-10-20 11:30:00'),
(104, 'active',    '2026-10-20 11:30:00', '2026-10-20 12:00:00'),
(105, 'active',  '2026-10-20 08:00:00', '2026-10-20 09:00:00'),
(105, 'idle',   '2026-10-20 09:00:00', '2026-10-20 09:10:00'),
(105, 'active',  '2026-10-20 09:10:00', '2026-10-20 10:30:00'),
(105, 'maintenance', '2026-10-20 10:30:00', '2026-10-20 10:45:00'),
(105, 'active',  '2026-10-20 10:45:00', '2026-10-20 12:00:00'),
(106, 'active',    '2026-10-20 08:00:00', '2026-10-20 08:50:00'),
(106, 'idle',     '2026-10-20 08:50:00', '2026-10-20 09:15:00'),
(106, 'active',    '2026-10-20 09:15:00', '2026-10-20 10:15:00'),
(106, 'idle',     '2026-10-20 10:15:00', '2026-10-20 11:00:00'),
(106, 'active',    '2026-10-20 11:00:00', '2026-10-20 12:00:00');

COMMIT;

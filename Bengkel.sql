--
-- PostgreSQL database dump
--

\restrict ZApp1QbRd57ubigTNgCKfy66DOTdqozYCYOa15T5rpuPdxlG8KQ64whoWTNgW19

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

-- Started on 2026-12-03 21:31:26

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 220 (class 1259 OID 49298)
-- Name: customer; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.customer (
    customerid integer NOT NULL,
    customername character varying(100) NOT NULL,
    phone character varying(20) NOT NULL,
    email character varying(100),
    address text,
    registrationdate date DEFAULT CURRENT_DATE
);


ALTER TABLE public.customer OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 49297)
-- Name: customer_customerid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.customer ALTER COLUMN customerid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.customer_customerid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 226 (class 1259 OID 49345)
-- Name: employee; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.employee (
    employeeid integer NOT NULL,
    employeename character varying(100) NOT NULL,
    phone character varying(20),
    email character varying(100),
    "position" character varying(30) NOT NULL,
    hiredate date DEFAULT CURRENT_DATE,
    salary numeric(12,2),
    CONSTRAINT employee_position_check CHECK ((("position")::text = ANY ((ARRAY['Admin'::character varying, 'Kasir'::character varying, 'Mekanik'::character varying, 'Pemilik'::character varying])::text[]))),
    CONSTRAINT employee_salary_check CHECK (((salary IS NULL) OR (salary >= (0)::numeric)))
);


ALTER TABLE public.employee OWNER TO postgres;

--
-- TOC entry 225 (class 1259 OID 49344)
-- Name: employee_employeeid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.employee ALTER COLUMN employeeid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.employee_employeeid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 227 (class 1259 OID 49358)
-- Name: mechanic; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.mechanic (
    mechanicid integer NOT NULL,
    specialization character varying(100),
    experienceyears integer DEFAULT 0,
    CONSTRAINT mechanic_experienceyears_check CHECK ((experienceyears >= 0))
);


ALTER TABLE public.mechanic OWNER TO postgres;

--
-- TOC entry 239 (class 1259 OID 49480)
-- Name: partusage; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.partusage (
    partusageid integer NOT NULL,
    servicedetailid integer NOT NULL,
    sparepartid integer NOT NULL,
    quantityused integer NOT NULL,
    unitprice numeric(12,2) NOT NULL,
    CONSTRAINT partusage_quantityused_check CHECK ((quantityused > 0)),
    CONSTRAINT partusage_unitprice_check CHECK ((unitprice >= (0)::numeric))
);


ALTER TABLE public.partusage OWNER TO postgres;

--
-- TOC entry 238 (class 1259 OID 49479)
-- Name: partusage_partusageid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.partusage ALTER COLUMN partusageid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.partusage_partusageid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 247 (class 1259 OID 49559)
-- Name: payment; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payment (
    paymentid integer NOT NULL,
    orderid integer NOT NULL,
    paymentdate timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    paymentmethod character varying(30) NOT NULL,
    amount numeric(12,2) NOT NULL,
    paymentstatus character varying(30) DEFAULT 'Berhasil'::character varying,
    CONSTRAINT payment_amount_check CHECK ((amount > (0)::numeric)),
    CONSTRAINT payment_paymentmethod_check CHECK (((paymentmethod)::text = ANY ((ARRAY['Cash'::character varying, 'Transfer'::character varying, 'QRIS'::character varying, 'Debit'::character varying])::text[]))),
    CONSTRAINT payment_paymentstatus_check CHECK (((paymentstatus)::text = ANY ((ARRAY['Berhasil'::character varying, 'Pending'::character varying, 'Dibatalkan'::character varying])::text[])))
);


ALTER TABLE public.payment OWNER TO postgres;

--
-- TOC entry 246 (class 1259 OID 49558)
-- Name: payment_paymentid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.payment ALTER COLUMN paymentid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.payment_paymentid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 243 (class 1259 OID 49513)
-- Name: purchase; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchase (
    purchaseid integer NOT NULL,
    supplierid integer NOT NULL,
    employeeid integer NOT NULL,
    purchasedate timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    purchasestatus character varying(30) DEFAULT 'Dipesan'::character varying,
    CONSTRAINT purchase_purchasestatus_check CHECK (((purchasestatus)::text = ANY ((ARRAY['Dipesan'::character varying, 'Diterima'::character varying, 'Dibatalkan'::character varying])::text[])))
);


ALTER TABLE public.purchase OWNER TO postgres;

--
-- TOC entry 242 (class 1259 OID 49512)
-- Name: purchase_purchaseid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.purchase ALTER COLUMN purchaseid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.purchase_purchaseid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 245 (class 1259 OID 49535)
-- Name: purchasedetail; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchasedetail (
    purchasedetailid integer NOT NULL,
    purchaseid integer NOT NULL,
    sparepartid integer NOT NULL,
    quantity integer NOT NULL,
    unitcost numeric(12,2) NOT NULL,
    CONSTRAINT purchasedetail_quantity_check CHECK ((quantity > 0)),
    CONSTRAINT purchasedetail_unitcost_check CHECK ((unitcost >= (0)::numeric))
);


ALTER TABLE public.purchasedetail OWNER TO postgres;

--
-- TOC entry 244 (class 1259 OID 49534)
-- Name: purchasedetail_purchasedetailid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.purchasedetail ALTER COLUMN purchasedetailid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.purchasedetail_purchasedetailid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 229 (class 1259 OID 49372)
-- Name: service; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service (
    serviceid integer NOT NULL,
    servicename character varying(100) NOT NULL,
    description text,
    serviceprice numeric(12,2) NOT NULL,
    estimatedduration integer,
    CONSTRAINT service_estimatedduration_check CHECK (((estimatedduration IS NULL) OR (estimatedduration > 0))),
    CONSTRAINT service_serviceprice_check CHECK ((serviceprice >= (0)::numeric))
);


ALTER TABLE public.service OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 49371)
-- Name: service_serviceid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.service ALTER COLUMN serviceid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.service_serviceid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 233 (class 1259 OID 49422)
-- Name: servicedetail; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.servicedetail (
    servicedetailid integer NOT NULL,
    orderid integer NOT NULL,
    serviceid integer NOT NULL,
    quantity integer DEFAULT 1,
    serviceprice numeric(12,2) NOT NULL,
    CONSTRAINT servicedetail_quantity_check CHECK ((quantity > 0)),
    CONSTRAINT servicedetail_serviceprice_check CHECK ((serviceprice >= (0)::numeric))
);


ALTER TABLE public.servicedetail OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 49421)
-- Name: servicedetail_servicedetailid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.servicedetail ALTER COLUMN servicedetailid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.servicedetail_servicedetailid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 249 (class 1259 OID 49579)
-- Name: servicehistory; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.servicehistory (
    historyid integer NOT NULL,
    orderid integer NOT NULL,
    historydate timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    servicesummary text,
    totalcost numeric(12,2) NOT NULL,
    nextservicedate date,
    CONSTRAINT servicehistory_totalcost_check CHECK ((totalcost >= (0)::numeric))
);


ALTER TABLE public.servicehistory OWNER TO postgres;

--
-- TOC entry 248 (class 1259 OID 49578)
-- Name: servicehistory_historyid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.servicehistory ALTER COLUMN historyid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.servicehistory_historyid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 231 (class 1259 OID 49385)
-- Name: serviceorder; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.serviceorder (
    orderid integer NOT NULL,
    customerid integer NOT NULL,
    vehicleid integer NOT NULL,
    mechanicid integer NOT NULL,
    receivedby integer NOT NULL,
    orderdate timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    completiondate timestamp without time zone,
    orderstatus character varying(30) DEFAULT 'Menunggu'::character varying,
    notes text,
    CONSTRAINT serviceorder_check CHECK (((completiondate IS NULL) OR (completiondate >= orderdate))),
    CONSTRAINT serviceorder_orderstatus_check CHECK (((orderstatus)::text = ANY ((ARRAY['Menunggu'::character varying, 'Dikerjakan'::character varying, 'Selesai'::character varying, 'Dibatalkan'::character varying])::text[])))
);


ALTER TABLE public.serviceorder OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 49384)
-- Name: serviceorder_orderid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.serviceorder ALTER COLUMN orderid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.serviceorder_orderid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 237 (class 1259 OID 49455)
-- Name: sparepart; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sparepart (
    sparepartid integer NOT NULL,
    categoryid integer NOT NULL,
    partname character varying(100) NOT NULL,
    partcode character varying(30) NOT NULL,
    stockquantity integer DEFAULT 0,
    minimumstock integer DEFAULT 5,
    purchaseprice numeric(12,2) NOT NULL,
    sellingprice numeric(12,2) NOT NULL,
    CONSTRAINT sparepart_minimumstock_check CHECK ((minimumstock >= 0)),
    CONSTRAINT sparepart_purchaseprice_check CHECK ((purchaseprice >= (0)::numeric)),
    CONSTRAINT sparepart_sellingprice_check CHECK ((sellingprice >= (0)::numeric)),
    CONSTRAINT sparepart_stockquantity_check CHECK ((stockquantity >= 0))
);


ALTER TABLE public.sparepart OWNER TO postgres;

--
-- TOC entry 236 (class 1259 OID 49454)
-- Name: sparepart_sparepartid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.sparepart ALTER COLUMN sparepartid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.sparepart_sparepartid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 235 (class 1259 OID 49445)
-- Name: sparepartcategory; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sparepartcategory (
    categoryid integer NOT NULL,
    categoryname character varying(100) NOT NULL,
    description text
);


ALTER TABLE public.sparepartcategory OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 49444)
-- Name: sparepartcategory_categoryid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.sparepartcategory ALTER COLUMN categoryid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.sparepartcategory_categoryid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 241 (class 1259 OID 49503)
-- Name: supplier; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.supplier (
    supplierid integer NOT NULL,
    suppliername character varying(100) NOT NULL,
    phone character varying(20),
    email character varying(100),
    address text
);


ALTER TABLE public.supplier OWNER TO postgres;

--
-- TOC entry 240 (class 1259 OID 49502)
-- Name: supplier_supplierid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.supplier ALTER COLUMN supplierid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.supplier_supplierid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 224 (class 1259 OID 49320)
-- Name: vehicle; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vehicle (
    vehicleid integer NOT NULL,
    customerid integer NOT NULL,
    vehicletypeid integer NOT NULL,
    brand character varying(50) NOT NULL,
    model character varying(50) NOT NULL,
    licenseplate character varying(15) NOT NULL,
    productionyear integer,
    color character varying(30),
    CONSTRAINT vehicle_productionyear_check CHECK (((productionyear IS NULL) OR ((productionyear >= 1900) AND (productionyear <= 2100))))
);


ALTER TABLE public.vehicle OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 49319)
-- Name: vehicle_vehicleid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.vehicle ALTER COLUMN vehicleid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.vehicle_vehicleid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 222 (class 1259 OID 49310)
-- Name: vehicletype; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vehicletype (
    vehicletypeid integer NOT NULL,
    typename character varying(50) NOT NULL,
    description text
);


ALTER TABLE public.vehicletype OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 49309)
-- Name: vehicletype_vehicletypeid_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.vehicletype ALTER COLUMN vehicletypeid ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.vehicletype_vehicletypeid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 5172 (class 0 OID 49298)
-- Dependencies: 220
-- Data for Name: customer; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customer (customerid, customername, phone, email, address, registrationdate) FROM stdin;
\.


--
-- TOC entry 5178 (class 0 OID 49345)
-- Dependencies: 226
-- Data for Name: employee; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.employee (employeeid, employeename, phone, email, "position", hiredate, salary) FROM stdin;
\.


--
-- TOC entry 5179 (class 0 OID 49358)
-- Dependencies: 227
-- Data for Name: mechanic; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.mechanic (mechanicid, specialization, experienceyears) FROM stdin;
\.


--
-- TOC entry 5191 (class 0 OID 49480)
-- Dependencies: 239
-- Data for Name: partusage; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.partusage (partusageid, servicedetailid, sparepartid, quantityused, unitprice) FROM stdin;
\.


--
-- TOC entry 5199 (class 0 OID 49559)
-- Dependencies: 247
-- Data for Name: payment; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payment (paymentid, orderid, paymentdate, paymentmethod, amount, paymentstatus) FROM stdin;
\.


--
-- TOC entry 5195 (class 0 OID 49513)
-- Dependencies: 243
-- Data for Name: purchase; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.purchase (purchaseid, supplierid, employeeid, purchasedate, purchasestatus) FROM stdin;
\.


--
-- TOC entry 5197 (class 0 OID 49535)
-- Dependencies: 245
-- Data for Name: purchasedetail; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.purchasedetail (purchasedetailid, purchaseid, sparepartid, quantity, unitcost) FROM stdin;
\.


--
-- TOC entry 5181 (class 0 OID 49372)
-- Dependencies: 229
-- Data for Name: service; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.service (serviceid, servicename, description, serviceprice, estimatedduration) FROM stdin;
\.


--
-- TOC entry 5185 (class 0 OID 49422)
-- Dependencies: 233
-- Data for Name: servicedetail; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.servicedetail (servicedetailid, orderid, serviceid, quantity, serviceprice) FROM stdin;
\.


--
-- TOC entry 5201 (class 0 OID 49579)
-- Dependencies: 249
-- Data for Name: servicehistory; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.servicehistory (historyid, orderid, historydate, servicesummary, totalcost, nextservicedate) FROM stdin;
\.


--
-- TOC entry 5183 (class 0 OID 49385)
-- Dependencies: 231
-- Data for Name: serviceorder; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.serviceorder (orderid, customerid, vehicleid, mechanicid, receivedby, orderdate, completiondate, orderstatus, notes) FROM stdin;
\.


--
-- TOC entry 5189 (class 0 OID 49455)
-- Dependencies: 237
-- Data for Name: sparepart; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sparepart (sparepartid, categoryid, partname, partcode, stockquantity, minimumstock, purchaseprice, sellingprice) FROM stdin;
\.


--
-- TOC entry 5187 (class 0 OID 49445)
-- Dependencies: 235
-- Data for Name: sparepartcategory; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sparepartcategory (categoryid, categoryname, description) FROM stdin;
\.


--
-- TOC entry 5193 (class 0 OID 49503)
-- Dependencies: 241
-- Data for Name: supplier; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.supplier (supplierid, suppliername, phone, email, address) FROM stdin;
\.


--
-- TOC entry 5176 (class 0 OID 49320)
-- Dependencies: 224
-- Data for Name: vehicle; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.vehicle (vehicleid, customerid, vehicletypeid, brand, model, licenseplate, productionyear, color) FROM stdin;
\.


--
-- TOC entry 5174 (class 0 OID 49310)
-- Dependencies: 222
-- Data for Name: vehicletype; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.vehicletype (vehicletypeid, typename, description) FROM stdin;
\.


--
-- TOC entry 5207 (class 0 OID 0)
-- Dependencies: 219
-- Name: customer_customerid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.customer_customerid_seq', 1, true);


--
-- TOC entry 5208 (class 0 OID 0)
-- Dependencies: 225
-- Name: employee_employeeid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.employee_employeeid_seq', 1, false);


--
-- TOC entry 5209 (class 0 OID 0)
-- Dependencies: 238
-- Name: partusage_partusageid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.partusage_partusageid_seq', 1, false);


--
-- TOC entry 5210 (class 0 OID 0)
-- Dependencies: 246
-- Name: payment_paymentid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.payment_paymentid_seq', 1, false);


--
-- TOC entry 5211 (class 0 OID 0)
-- Dependencies: 242
-- Name: purchase_purchaseid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.purchase_purchaseid_seq', 1, false);


--
-- TOC entry 5212 (class 0 OID 0)
-- Dependencies: 244
-- Name: purchasedetail_purchasedetailid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.purchasedetail_purchasedetailid_seq', 1, false);


--
-- TOC entry 5213 (class 0 OID 0)
-- Dependencies: 228
-- Name: service_serviceid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.service_serviceid_seq', 1, false);


--
-- TOC entry 5214 (class 0 OID 0)
-- Dependencies: 232
-- Name: servicedetail_servicedetailid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.servicedetail_servicedetailid_seq', 1, false);


--
-- TOC entry 5215 (class 0 OID 0)
-- Dependencies: 248
-- Name: servicehistory_historyid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.servicehistory_historyid_seq', 1, false);


--
-- TOC entry 5216 (class 0 OID 0)
-- Dependencies: 230
-- Name: serviceorder_orderid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.serviceorder_orderid_seq', 1, false);


--
-- TOC entry 5217 (class 0 OID 0)
-- Dependencies: 236
-- Name: sparepart_sparepartid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.sparepart_sparepartid_seq', 1, false);


--
-- TOC entry 5218 (class 0 OID 0)
-- Dependencies: 234
-- Name: sparepartcategory_categoryid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.sparepartcategory_categoryid_seq', 1, false);


--
-- TOC entry 5219 (class 0 OID 0)
-- Dependencies: 240
-- Name: supplier_supplierid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.supplier_supplierid_seq', 1, false);


--
-- TOC entry 5220 (class 0 OID 0)
-- Dependencies: 223
-- Name: vehicle_vehicleid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.vehicle_vehicleid_seq', 1, false);


--
-- TOC entry 5221 (class 0 OID 0)
-- Dependencies: 221
-- Name: vehicletype_vehicletypeid_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.vehicletype_vehicletypeid_seq', 1, false);


--
-- TOC entry 4967 (class 2606 OID 49308)
-- Name: customer customer_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer
    ADD CONSTRAINT customer_pkey PRIMARY KEY (customerid);


--
-- TOC entry 4975 (class 2606 OID 49357)
-- Name: employee employee_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employee
    ADD CONSTRAINT employee_email_key UNIQUE (email);


--
-- TOC entry 4977 (class 2606 OID 49355)
-- Name: employee employee_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employee
    ADD CONSTRAINT employee_pkey PRIMARY KEY (employeeid);


--
-- TOC entry 4979 (class 2606 OID 49365)
-- Name: mechanic mechanic_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mechanic
    ADD CONSTRAINT mechanic_pkey PRIMARY KEY (mechanicid);


--
-- TOC entry 4993 (class 2606 OID 49491)
-- Name: partusage partusage_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.partusage
    ADD CONSTRAINT partusage_pkey PRIMARY KEY (partusageid);


--
-- TOC entry 5001 (class 2606 OID 49572)
-- Name: payment payment_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT payment_pkey PRIMARY KEY (paymentid);


--
-- TOC entry 4997 (class 2606 OID 49523)
-- Name: purchase purchase_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase
    ADD CONSTRAINT purchase_pkey PRIMARY KEY (purchaseid);


--
-- TOC entry 4999 (class 2606 OID 49546)
-- Name: purchasedetail purchasedetail_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchasedetail
    ADD CONSTRAINT purchasedetail_pkey PRIMARY KEY (purchasedetailid);


--
-- TOC entry 4981 (class 2606 OID 49383)
-- Name: service service_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service
    ADD CONSTRAINT service_pkey PRIMARY KEY (serviceid);


--
-- TOC entry 4985 (class 2606 OID 49433)
-- Name: servicedetail servicedetail_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicedetail
    ADD CONSTRAINT servicedetail_pkey PRIMARY KEY (servicedetailid);


--
-- TOC entry 5003 (class 2606 OID 49592)
-- Name: servicehistory servicehistory_orderid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicehistory
    ADD CONSTRAINT servicehistory_orderid_key UNIQUE (orderid);


--
-- TOC entry 5005 (class 2606 OID 49590)
-- Name: servicehistory servicehistory_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicehistory
    ADD CONSTRAINT servicehistory_pkey PRIMARY KEY (historyid);


--
-- TOC entry 4983 (class 2606 OID 49400)
-- Name: serviceorder serviceorder_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.serviceorder
    ADD CONSTRAINT serviceorder_pkey PRIMARY KEY (orderid);


--
-- TOC entry 4989 (class 2606 OID 49473)
-- Name: sparepart sparepart_partcode_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sparepart
    ADD CONSTRAINT sparepart_partcode_key UNIQUE (partcode);


--
-- TOC entry 4991 (class 2606 OID 49471)
-- Name: sparepart sparepart_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sparepart
    ADD CONSTRAINT sparepart_pkey PRIMARY KEY (sparepartid);


--
-- TOC entry 4987 (class 2606 OID 49453)
-- Name: sparepartcategory sparepartcategory_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sparepartcategory
    ADD CONSTRAINT sparepartcategory_pkey PRIMARY KEY (categoryid);


--
-- TOC entry 4995 (class 2606 OID 49511)
-- Name: supplier supplier_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier
    ADD CONSTRAINT supplier_pkey PRIMARY KEY (supplierid);


--
-- TOC entry 4971 (class 2606 OID 49333)
-- Name: vehicle vehicle_licenseplate_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle
    ADD CONSTRAINT vehicle_licenseplate_key UNIQUE (licenseplate);


--
-- TOC entry 4973 (class 2606 OID 49331)
-- Name: vehicle vehicle_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle
    ADD CONSTRAINT vehicle_pkey PRIMARY KEY (vehicleid);


--
-- TOC entry 4969 (class 2606 OID 49318)
-- Name: vehicletype vehicletype_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicletype
    ADD CONSTRAINT vehicletype_pkey PRIMARY KEY (vehicletypeid);


--
-- TOC entry 5008 (class 2606 OID 49366)
-- Name: mechanic mechanic_mechanicid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mechanic
    ADD CONSTRAINT mechanic_mechanicid_fkey FOREIGN KEY (mechanicid) REFERENCES public.employee(employeeid);


--
-- TOC entry 5016 (class 2606 OID 49492)
-- Name: partusage partusage_servicedetailid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.partusage
    ADD CONSTRAINT partusage_servicedetailid_fkey FOREIGN KEY (servicedetailid) REFERENCES public.servicedetail(servicedetailid);


--
-- TOC entry 5017 (class 2606 OID 49497)
-- Name: partusage partusage_sparepartid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.partusage
    ADD CONSTRAINT partusage_sparepartid_fkey FOREIGN KEY (sparepartid) REFERENCES public.sparepart(sparepartid);


--
-- TOC entry 5022 (class 2606 OID 49573)
-- Name: payment payment_orderid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT payment_orderid_fkey FOREIGN KEY (orderid) REFERENCES public.serviceorder(orderid);


--
-- TOC entry 5018 (class 2606 OID 49529)
-- Name: purchase purchase_employeeid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase
    ADD CONSTRAINT purchase_employeeid_fkey FOREIGN KEY (employeeid) REFERENCES public.employee(employeeid);


--
-- TOC entry 5019 (class 2606 OID 49524)
-- Name: purchase purchase_supplierid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase
    ADD CONSTRAINT purchase_supplierid_fkey FOREIGN KEY (supplierid) REFERENCES public.supplier(supplierid);


--
-- TOC entry 5020 (class 2606 OID 49547)
-- Name: purchasedetail purchasedetail_purchaseid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchasedetail
    ADD CONSTRAINT purchasedetail_purchaseid_fkey FOREIGN KEY (purchaseid) REFERENCES public.purchase(purchaseid);


--
-- TOC entry 5021 (class 2606 OID 49552)
-- Name: purchasedetail purchasedetail_sparepartid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchasedetail
    ADD CONSTRAINT purchasedetail_sparepartid_fkey FOREIGN KEY (sparepartid) REFERENCES public.sparepart(sparepartid);


--
-- TOC entry 5013 (class 2606 OID 49434)
-- Name: servicedetail servicedetail_orderid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicedetail
    ADD CONSTRAINT servicedetail_orderid_fkey FOREIGN KEY (orderid) REFERENCES public.serviceorder(orderid);


--
-- TOC entry 5014 (class 2606 OID 49439)
-- Name: servicedetail servicedetail_serviceid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicedetail
    ADD CONSTRAINT servicedetail_serviceid_fkey FOREIGN KEY (serviceid) REFERENCES public.service(serviceid);


--
-- TOC entry 5023 (class 2606 OID 49593)
-- Name: servicehistory servicehistory_orderid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servicehistory
    ADD CONSTRAINT servicehistory_orderid_fkey FOREIGN KEY (orderid) REFERENCES public.serviceorder(orderid);


--
-- TOC entry 5009 (class 2606 OID 49401)
-- Name: serviceorder serviceorder_customerid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.serviceorder
    ADD CONSTRAINT serviceorder_customerid_fkey FOREIGN KEY (customerid) REFERENCES public.customer(customerid);


--
-- TOC entry 5010 (class 2606 OID 49411)
-- Name: serviceorder serviceorder_mechanicid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.serviceorder
    ADD CONSTRAINT serviceorder_mechanicid_fkey FOREIGN KEY (mechanicid) REFERENCES public.mechanic(mechanicid);


--
-- TOC entry 5011 (class 2606 OID 49416)
-- Name: serviceorder serviceorder_receivedby_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.serviceorder
    ADD CONSTRAINT serviceorder_receivedby_fkey FOREIGN KEY (receivedby) REFERENCES public.employee(employeeid);


--
-- TOC entry 5012 (class 2606 OID 49406)
-- Name: serviceorder serviceorder_vehicleid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.serviceorder
    ADD CONSTRAINT serviceorder_vehicleid_fkey FOREIGN KEY (vehicleid) REFERENCES public.vehicle(vehicleid);


--
-- TOC entry 5015 (class 2606 OID 49474)
-- Name: sparepart sparepart_categoryid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sparepart
    ADD CONSTRAINT sparepart_categoryid_fkey FOREIGN KEY (categoryid) REFERENCES public.sparepartcategory(categoryid);


--
-- TOC entry 5006 (class 2606 OID 49334)
-- Name: vehicle vehicle_customerid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle
    ADD CONSTRAINT vehicle_customerid_fkey FOREIGN KEY (customerid) REFERENCES public.customer(customerid);


--
-- TOC entry 5007 (class 2606 OID 49339)
-- Name: vehicle vehicle_vehicletypeid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle
    ADD CONSTRAINT vehicle_vehicletypeid_fkey FOREIGN KEY (vehicletypeid) REFERENCES public.vehicletype(vehicletypeid);


-- Completed on 2026-12-03 21:31:26

--
-- PostgreSQL database dump complete
--

\unrestrict ZApp1QbRd57ubigTNgCKfy66DOTdqozYCYOa15T5rpuPdxlG8KQ64whoWTNgW19

